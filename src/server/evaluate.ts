import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {chromium} from 'playwright'
import {emptyFindings,rubricVersion,type Finding} from '../lib/rubric'
import type {Source,Revision,Report} from '../lib/contracts'
import {db,iso} from './db'
import {fetchPublic,manifest,phetSim,type Document,type Target} from './sources'
const requireModule=createRequire(import.meta.url)
export const engine='Scoped rules v1'
type Probe={ready:boolean;loginFields:number;focus:string[];version:string;violations:string[];at:string}
async function simulationProbe(html:string):Promise<Probe>{
  const browser=await chromium.launch({...(process.env.EDUX_BROWSER_CHANNEL?{channel:process.env.EDUX_BROWSER_CHANNEL}:{}),chromiumSandbox:true,timeout:8000})
  const timer=setTimeout(()=>void browser.close().catch(()=>{}),30000)
  try{
    const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,permissions:[]})
    await context.route('**/*',route=>route.request().url()===phetSim&&route.request().resourceType()==='document'?route.fulfill({contentType:'text/html',body:html}):route.abort())
    await context.routeWebSocket('**/*',socket=>socket.close())
    const page=await context.newPage();await page.goto(phetSim,{timeout:10000,waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.body.innerText.includes('Balance')&&document.querySelectorAll('svg,canvas').length>0,{},{timeout:8000})
    const loginFields=await page.locator('input[type="email"],input[type="password"]').count()
    const focus:string[]=[]
    for(let i=0;i<10;i++){await page.keyboard.press('Tab');focus.push(await page.evaluate(()=>document.activeElement?.tagName||'none'))}
    const version=await page.evaluate(()=>String((window as unknown as {phet?:{chipper?:{version?:string}}}).phet?.chipper?.version||'unreported'))
    await page.addScriptTag({content:readFileSync(requireModule.resolve('axe-core/axe.min.js'),'utf8')})
    const violations=await page.evaluate(async()=>{const a=(window as unknown as {axe:{run:(options:unknown)=>Promise<{violations:{id:string}[]}>}}).axe;return (await a.run({runOnly:{type:'rule',values:['button-name','image-alt','label','color-contrast']}})).violations.map(v=>v.id)})
    return {ready:true,loginFields,focus,version,violations,at:iso()}
  }finally{clearTimeout(timer);await browser.close()}
}
async function uploadDocs(id:string,limits:string[]):Promise<Document[]>{
  const rows=db().prepare('SELECT id,name,data FROM uploads WHERE reportId=? AND expires>?').all(id,Date.now()) as {id:string;name:string;data:Buffer}[]
  const docs:Document[]=[]
  for(const file of rows){
    try{
      let text=''
      if(/\.pdf$/i.test(file.name)){
        const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs')
        const task=getDocument({data:new Uint8Array(file.data),useSystemFonts:false,disableFontFace:true})
        try{const pdf=await task.promise;for(let n=1;n<=Math.min(pdf.numPages,100)&&text.length<30000;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();text+=content.items.map(item=>'str'in item?item.str:'').join(' ')+' ';page.cleanup()}}finally{await task.destroy()}
      }else text=new TextDecoder('utf-8',{fatal:true}).decode(file.data)
      text=text.replace(/\s+/g,' ').trim().slice(0,30000)
      if(!text)throw Error('No extractable text')
      docs.push({kind:'Private upload',reference:'upload:'+file.id,scope:file.name,excerpt:text.slice(0,250),at:iso(),text})
    }catch{limits.push(file.name+': text extraction unavailable.')}
  }
  return docs
}
function citation(doc:Document,quote:string,method:string,strength:'Low'|'Moderate'='Low'){
  if(!quote||!doc.text.includes(quote))throw Error('Unverified source excerpt.')
  return {reference:doc.reference,method,observation:quote,strength,observedAt:doc.at}
}
function assign(findings:Finding[],id:string,patch:Partial<Finding>){const f=findings.find(f=>f.id===id&&f.applicable);if(f)Object.assign(f,patch)}
export async function evaluate(report:Report):Promise<Revision>{
  const at=iso(),limits:string[]=[],stages:Record<string,number>={},start=Date.now()
  const targets=manifest(report.tool.url),docs=await uploadDocs(report.id,limits)
  if(!targets.length)limits.push(report.tool.url?'Homepage domain awaits operator approval.':'Illustrative profile has no public evidence source.')
  async function collect(t:Target){
    for(let attempt=0;attempt<2;attempt++)try{return await fetchPublic(t)}catch(e){if(attempt===1)limits.push(t.kind+': '+(e instanceof Error?e.message:'Source unavailable.'))}
  }
  const collected=await Promise.all(targets.map(collect))
  for(const d of collected)if(d)docs.push(d)
  const extra=collected.flatMap(d=>d?.links||[]).slice(0,6-targets.length)
  for(const d of await Promise.all(extra.map(collect)))if(d)docs.push(d)
  const findings=emptyFindings(report.tool.ai),sources:Source[]=docs.map(({reference,kind,scope,excerpt,at})=>({reference,kind,scope,excerpt,at}))
  stages.collection=Date.now()-start
  let probe:Probe|undefined
  const sim=docs.find(d=>d.reference===phetSim)
  if(sim?.html){try{probe=await simulationProbe(sim.html);sources.push({kind:'Browser observation',reference:phetSim,at:probe.at,scope:'Balancing Act '+probe.version+' · initial task selection',excerpt:'Opened without credentials. Login controls: '+probe.loginFields+'. Tab sequence: '+probe.focus.join(', ')+'. Automated control/contrast checks: '+(probe.violations.join(', ')||'no violations detected')+'.'})}catch{limits.push('The isolated simulation walkthrough was unavailable. Browser-dependent findings remain unknown.')}}
  stages.browser=Date.now()-start-stages.collection
  const safetyStart=Date.now(),policy=docs.find(d=>d.kind==='Privacy policy' && d.reference==='https://phet.colorado.edu/en/privacy-policy' && !!sim)
  // This reviewed adapter applies only to the documented anonymous PhET simulation path.
  if(policy){
    const noIdentity=policy.text.match(/For a user leveraging these resources without signing into our website, no personally identifiable user information is collected, used, or shared\./i)?.[0]
    if(noIdentity){const observed=probe?.ready&&probe.loginFields===0
      assign(findings,'S1',{grade:observed?1:null,gate:observed?'Passed':'Unknown',reason:observed?'The anonymous simulation opened without identity fields and the policy covers this path. Subsequent data flows were not observed.':'Policy found. The anonymous task path still needs direct observation.',evidence:citation(policy,noIdentity,'Official policy'+(observed?' and isolated launch of v'+probe!.version:''),observed?'Moderate':'Low')})
    }
    const ageTerms=policy.text.match(/PhET simulations are intended to be used by students in preschool, K-12, or college\./i)?.[0]
    if(ageTerms)assign(findings,'S2',{reason:'The policy covers student simulation use. Age-specific safeguards throughout the requested activity still need inspection.',evidence:citation(policy,ageTerms,'Official age-scope statement')})
  }
  for(const [kind,id,pattern] of [
    ["Privacy policy","S1",/[^.!?]{0,80}(?:personal data|personal information|student data)[^.!?]{1,125}/i],
    ["Terms","S2",/[^.!?]{0,80}(?:age of|years of age|years old|children under)[^.!?]{1,110}/i]
  ] as const){
    if(findings.find(f=>f.id===id)?.evidence)continue
    const doc=docs.find(d=>d.kind===kind),match=doc?.text.match(pattern)?.[0]?.trim()
    if(doc&&match)assign(findings,id,{reason:"A relevant policy passage was located. Its applicability to the tested classroom path needs verification.",evidence:citation(doc,match,"Official document excerpt")})
  }
  stages.safety=Date.now()-safetyStart
  const usabilityStart=Date.now()
  if(probe){
    const evidence={reference:phetSim,method:'Isolated Playwright walkthrough · version '+probe.version,strength:'Moderate' as const,observedAt:probe.at,observation:'From the initial task selector, pressed Tab ten times. Focus targets: '+probe.focus.join(', ')+'.'}
    const blocked=probe.focus.length===10&&probe.focus.every(t=>t==='BODY'||t==='HTML')
    assign(findings,'U1',{grade:blocked?0:null,reason:blocked?'The tested Tab path could not reach a task selector in ten presses.':'Focus was sampled. Completion and exit still require a full keyboard walkthrough.',evidence})
    assign(findings,'U2',{grade:probe.violations.length?1:null,reason:probe.violations.length?'The scoped accessibility scan found a control or content limitation.':'Automated checks ran. Meaningful descriptions still require human inspection.',evidence:{...evidence,method:'axe-core · initial task selector',observation:'Tested button names, image alternatives, labels and colour contrast. Flagged rules: '+(probe.violations.join(', ')||'none')+'.'}})
  }
  stages.usability=Date.now()-usabilityStart
  const learningStart=Date.now(),product=docs.find(d=>d.kind==='Product page'&&d.text&&d.excerpt&&d.text.includes(d.excerpt))
  if(product)assign(findings,'L1',{reason:'The product description documents the activity. A subject reviewer must verify accuracy and classroom fit.',evidence:citation(product,product.excerpt,'Official product description')})
  const upload=docs.find(d=>d.kind==='Private upload')
  if(upload&&!product)assign(findings,'L1',{reason:'Supporting material was received. A subject reviewer must verify the activity against the class objective.',evidence:citation(upload,upload.excerpt,'Unverified submitted material')})
  const study=docs.find(d=>d.kind==='Research');if(study)assign(findings,'L3',{reason:'Platform-level research is available. A matching outcome comparison for this simulation and classroom use is missing.'})
  stages.learning=Date.now()-learningStart
  const previous=report.revisions.at(-1)
  for(const finding of findings){const human=previous?.findings.find(f=>f.id===finding.id&&f.evidence?.method.startsWith('Firsthand review by '));if(human)Object.assign(finding,human)}
  const version=probe?.version??(sim?.html?'Content '+createHash('sha256').update(sim.html).digest('hex').slice(0,12):'Tool version unreported')
  return {at,findings,sources,limits,version,engine:engine+' · rubric '+rubricVersion,stages,note:'Collected '+sources.length+' source and observation records.'}
}
