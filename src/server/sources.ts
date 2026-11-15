import {lookup} from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import ipaddr from 'ipaddr.js'
import {load} from 'cheerio'
import type {Source} from '../lib/contracts'
export const phetPage='https://phet.colorado.edu/en/simulations/balancing-act'
export const phetSim='https://phet.colorado.edu/sims/html/balancing-act/latest/balancing-act_en.html'
export type Target={url:string;kind:string;scope:string}
export type Document=Source & {text:string;html?:string;links?:Target[]}
const publication='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=18974334&retmode=json'
const phetManifest:Target[]=[
  {url:phetPage,kind:'Product page',scope:'Balancing Act'},
  {url:'https://phet.colorado.edu/en/privacy-policy',kind:'Privacy policy',scope:'PhET platform'},
  {url:'https://phet.colorado.edu/en/terms-of-use',kind:'Terms',scope:'PhET platform'},
  {url:phetSim,kind:'Simulation',scope:'Balancing Act · English'},
  {url:publication,kind:'Research',scope:'PhET platform · product-family study'}
]
export function allowedHosts(){return new Set(['phet.colorado.edu',...(process.env.EDUX_ALLOWED_HOSTS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)])}
export function manifest(url?:string):Target[]{
  if(!url)return []
  if(url===phetPage||url===phetSim)return phetManifest
  return allowedHosts().has(new URL(url).hostname)?[{url,kind:'Product page',scope:'Submitted homepage'}]:[]
}
export function publicAddress(address:string){try{return ipaddr.process(address).range()==='unicast'}catch{return false}}
export async function fetchPublic(target:Target):Promise<Document>{
  const u=new URL(target.url)
  const approved=allowedHosts().has(u.hostname)||phetManifest.some(t=>t.url===target.url)
  if(!approved||!['https:','http:'].includes(u.protocol)||u.port||u.username||u.password)throw Error('Destination outside approved fetch scope.')
  const addresses=await Promise.race([lookup(u.hostname,{all:true}),new Promise<never>((_,reject)=>{const t=setTimeout(()=>reject(Error('DNS timeout.')),5000);t.unref()})])
  if(!addresses.length||addresses.some(a=>!publicAddress(a.address)))throw Error('Destination did not resolve exclusively to public addresses.')
  const ip=addresses.find(a=>a.family===4)??addresses[0]
  const html=await new Promise<string>((resolve,reject)=>{
    // Connect to the validated address; retain the original Host and TLS server name.
    const client=u.protocol==='https:'?https:http
    const req=client.get({hostname:ip.address,servername:u.hostname,path:u.pathname+u.search,headers:{host:u.host,accept:'text/html,text/plain', 'accept-encoding':'identity','user-agent':'EduX-Evidence/1.0'},agent:false},res=>{
      const fail=(why:string)=>{res.destroy();reject(Error(why))}
      if(res.statusCode!==200)return fail('Source returned HTTP '+res.statusCode+'; redirects and challenge pages are skipped.')
      const mime=res.headers['content-type']||''
      if(!(target.url===publication&&mime.includes('json'))&&!/^text\/(html|plain)/i.test(mime))return fail('Unsupported source content type.')
      const max=target.url===phetSim?6*1024*1024:1800000
      const chunks:Buffer[]=[];let size=0
      res.on('data',(c:Buffer)=>{size+=c.length;if(size>max)fail('Source exceeded the size limit.');else chunks.push(c)})
      res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));res.on('error',reject)
    })
    const timer=setTimeout(()=>req.destroy(Error('Source timed out.')),10000)
    req.once('close',()=>clearTimeout(timer));req.on('error',reject)
  })
  if(target.url===publication){
    const record=JSON.parse(html).result?.["18974334"]
    if(record?.uid!=="18974334"||typeof record.title!=="string")throw Error("Publication record could not be verified.")
    const excerpt=record.title+" · "+record.source+" · "+record.pubdate
    return {reference:target.url,kind:target.kind,scope:target.scope,at:new Date().toISOString(),text:excerpt,excerpt}
  }
  const $=load(html);
  const links:Target[]=[]
  if(target.kind==="Product page" && target.url!==phetPage){
    for(const a of $("a[href]").toArray()){
      const label=$(a).text().trim(),href=$(a).attr("href")!
      const kind=/privacy/i.test(label)?"Privacy policy":/terms (of|and)/i.test(label)?"Terms":/accessibility/i.test(label)?"Accessibility":/teaching guide/i.test(label)?"Teaching guide":""
      if(!kind||links.some(l=>l.kind===kind))continue
      try{const ref=new URL(href,u);ref.hash="";if(ref.origin===u.origin&&ref.href!==u.href)links.push({url:ref.href,kind,scope:"Official linked document"})}catch{continue}
    }
  }
  const description=$('meta[name="description"]').attr('content')||''
  $('script,style,header,footer,nav,noscript').remove()
  const title=$('title').text().replace(/[\u202a-\u202e]/g,'').trim()
  if(/checking your browser|just a moment|verify you are human|captcha/i.test(title))throw Error('Source access challenge.')
  const text=(description+' '+$('body').text()).replace(/\s+/g,' ').trim().slice(0,30000)
  return {reference:target.url,kind:target.kind,scope:target.scope,at:new Date().toISOString(),excerpt:(description||title||text).slice(0,250),text,links,...(target.url===phetSim?{html}:{})}
}
