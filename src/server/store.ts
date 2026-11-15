import {createHash,randomUUID} from 'node:crypto'
import {z} from 'zod'
import {db,iso,Problem,hosted} from './db'
import {requireRole} from './auth'
import {ages,rubric,reviewerCriterion} from '../lib/rubric'
import {categories,type Tool} from '../lib/catalogue'
import type {Actor,Report,Revision,Snapshot,Submission,RunStatus} from '../lib/contracts'
export const contextSchema=z.object({age:z.enum(ages),subject:z.string().trim().min(1).max(100),use:z.string().trim().min(1).max(600)})
const toolSchema=z.object({name:z.string().trim().min(1).max(100),url:z.string().url().max(2048),ai:z.enum(['No','Non-generative','Generative','Unknown']),category:z.enum(categories as [string,...string[]])})
export type InputFile={name:string;data:Buffer}
type Row={id:string;owner:string;reviewer:string;slug:string;context:string;status:RunStatus;created:string;error:string;body:string}
const select='SELECT e.*,t.body FROM evaluations e JOIN tools t ON e.slug=t.slug '
export function readRow(id:string){return db().prepare(select+' WHERE e.id=?').get(id) as Row|undefined}
export function accessible(row:Row|undefined,user:Actor|null){return !!row&&!!user&&(row.owner===user.id||row.reviewer===user.id&&user.role==='reviewer')}
export function getReport(row:Row):Report{
  return {id:row.id,tool:JSON.parse(row.body),context:JSON.parse(row.context),status:row.status,created:row.created,error:row.error,
    files:db().prepare('SELECT id,name FROM uploads WHERE reportId=? AND expires>?').all(row.id,Date.now()) as Report['files'],
    revisions:(db().prepare('SELECT body FROM revisions WHERE reportId=? ORDER BY number').all(row.id) as {body:string}[]).map(r=>JSON.parse(r.body))}
}
export function snapshot(user:Actor|null):Snapshot{
  const tools=(db().prepare('SELECT body FROM tools WHERE listed=1').all() as {body:string}[]).map(r=>JSON.parse(r.body) as Tool).sort((a,b)=>a.name.localeCompare(b.name))
  const rows=user&&user.role!=='moderator'?db().prepare(select+' WHERE '+(user.role==='teacher'?'e.owner':'e.reviewer')+'=? ORDER BY created DESC').all(user.id) as Row[]:[]
  const query='SELECT s.reportId,s.status,s.reason,t.slug,t.body FROM submissions s JOIN evaluations e ON s.reportId=e.id JOIN tools t ON e.slug=t.slug'
  const subs=!user||user.role==='reviewer'?[]:user.role==='moderator'?db().prepare(query+' ORDER BY e.created DESC').all():db().prepare(query+' WHERE e.owner=?').all(user.id)
  return {user,tools,reports:rows.map(getReport),submissions:(subs as (Omit<Submission,'tool'>&{body:string})[]).map(({body,...s})=>({...s,tool:JSON.parse(body)})),local:!hosted}
}
export function canonical(raw:string){
  let u:URL;try{u=new URL(raw)}catch{throw new Problem(422,'Enter a valid public URL.')}
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||!u.hostname.includes('.')||/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)||/\.(local|internal|localhost)$/.test(u.hostname))throw new Problem(422,'Enter a public HTTP or HTTPS homepage.')
  u.hash='';for(const key of [...u.searchParams.keys()])if(key.startsWith('utm_'))u.searchParams.delete(key)
  u.searchParams.sort();return u.origin+u.pathname.replace(/\/+$/,'')+u.search
}
export function submit(user:Actor|null,raw:Record<string,unknown>,files:InputFile[],key:string,newTool:boolean){
  const owner=requireRole(user,'teacher').id
  const ctx=contextSchema.parse(raw.context??raw), incoming=newTool?toolSchema.parse(raw):null
  const url=incoming?canonical(incoming.url):null
  const idempotency=z.string().min(1).max(128).parse(key)
  const digest=createHash('sha256').update(JSON.stringify([ctx,incoming,raw.slug,files.map(f=>[f.name,createHash('sha256').update(f.data).digest('hex')])])).digest('hex')
  return db().transaction(()=>{
    const old=db().prepare('SELECT id,digest FROM evaluations WHERE owner=? AND requestKey=?').get(owner,idempotency) as {id:string;digest:string}|undefined
    if(old){if(old.digest!==digest)throw new Problem(409,'This request key was already used for different input.');return old.id}
    let slug:string
    if(incoming){
      const same=db().prepare('SELECT slug FROM tools WHERE url=? AND listed=1').get(url) as {slug:string}|undefined
      if(same)throw new Problem(409,'This tool is already listed. Open its profile to request an evaluation.','/tools/'+same.slug)
      slug=(incoming.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60)||'tool')+'-'+randomUUID().slice(0,8)
      const tool:Tool={...incoming,url:url!,slug,art:'generic',ages:[],description:'Public baseline pending.'}
      db().prepare('INSERT INTO tools VALUES(?,?,?,0)').run(slug,url,JSON.stringify(tool))
    }else{
      slug=z.string().max(140).parse(raw.slug)
      if(!db().prepare('SELECT 1 FROM tools WHERE slug=? AND listed=1').get(slug))throw new Problem(404,'Tool unavailable.')
    }
    const id=randomUUID()
    db().prepare('INSERT INTO evaluations(id,owner,reviewer,slug,context,status,created,requestKey,digest) VALUES(?,?,?,?,?,?,?,?,?)').run(id,owner,process.env.EDUX_REVIEWER_ID||'reviewer',slug,JSON.stringify(ctx),'queued',iso(),idempotency,digest)
    if(newTool)db().prepare("INSERT INTO submissions(reportId,status) VALUES(?,'Pending')").run(id)
    for(const f of files)db().prepare('INSERT INTO uploads VALUES(?,?,?,?,?)').run(randomUUID(),id,f.name,f.data,Date.now()+30*86400000)
    db().prepare('INSERT INTO jobs(reportId) VALUES(?)').run(id);return id
  }).immediate()
}
export function appendRevision(id:string,rev:Revision){
  const next=(db().prepare('SELECT COALESCE(MAX(number),0)+1 AS n FROM revisions WHERE reportId=?').get(id) as {n:number}).n
  db().prepare('INSERT INTO revisions VALUES(?,?,?)').run(id,next,JSON.stringify(rev))
  const status=rev.findings.some(f=>f.applicable&&(f.grade===null||f.gate==='Unknown'))||rev.limits.length?'preliminary':'complete'
  db().prepare('UPDATE evaluations SET status=?,error=? WHERE id=?').run(status,'',id)
  const target=db().prepare("SELECT slug FROM baselines WHERE reportId=?").get(id) as {slug:string}|undefined
  if(target){
    const row=readRow(id)!,tool=JSON.parse(row.body) as Tool,context=contextSchema.parse(JSON.parse(row.context))
    if(row.owner!=="moderator"||rev.sources.some(s=>s.kind==="Private upload")||rev.findings.some(f=>f.evidence?.reference.startsWith("upload:")))throw Error("Public-only baseline required.")
    tool.baseline={context,findings:rev.findings,date:rev.at,live:true,sources:rev.sources,version:rev.version}
    tool.ages=[context.age]
    tool.description=rev.sources.find(s=>s.kind==="Product page")?.excerpt||"Public classroom evaluation."
    db().prepare("UPDATE tools SET body=? WHERE slug=? AND listed=1").run(JSON.stringify(tool),target.slug)
  }
}
export function enqueueBaseline(user:Actor|null,id:string,raw:unknown){
  const mod=requireRole(user,"moderator"),ctx=contextSchema.parse(raw)
  return db().transaction(()=>{
    const row=readRow(id)
    if(!row||!db().prepare("SELECT 1 FROM submissions WHERE reportId=? AND status='Approved'").get(id))throw new Problem(409,"Approve the listing before requesting a public baseline.")
    const active=db().prepare("SELECT b.reportId FROM baselines b JOIN jobs j ON j.reportId=b.reportId WHERE b.slug=?").get(row.slug) as {reportId:string}|undefined
    if(active)return active.reportId
    const run=randomUUID()
    db().prepare("INSERT INTO evaluations(id,owner,reviewer,slug,context,status,created,requestKey,digest) VALUES(?,?,NULL,?,?,'queued',?,?,?)").run(run,mod.id,row.slug,JSON.stringify(ctx),iso(),run,run)
    db().prepare("INSERT INTO baselines VALUES(?,?)").run(run,row.slug)
    db().prepare("INSERT INTO jobs(reportId) VALUES(?)").run(run)
    return run
  }).immediate()
}
export function review(user:Actor|null,id:string,raw:unknown){
  const reviewer=requireRole(user,'reviewer')
  const input=z.object({criterion:z.string(),context:z.string().trim().min(1).max(300),observed:z.string().trim().min(1).max(1000),reference:z.string().trim().min(1).max(300),grade:z.union([z.literal(0),z.literal(1),z.literal(2),z.null()]),version:z.number().int().positive(),gate:z.enum(["Passed","Failed","Unknown"]).optional(),artifact:z.string().max(300).optional(),resolve:z.boolean().optional()}).parse(raw)
  db().transaction(()=>{
    const row=readRow(id);if(!row||!accessible(row,reviewer))throw new Problem(404,'Report unavailable.')
    const report=getReport(row),rev=report.revisions.at(-1)
    if(!rev||report.revisions.length!==input.version||['queued','running'].includes(row.status))throw new Problem(409,'The report changed. Reload before reviewing.')
    const finding=rev.findings.find(f=>f.id===input.criterion)
    const criterion=rubric.find(c=>c.id===input.criterion)
    if(!finding?.applicable||!criterion||!reviewerCriterion(criterion))throw new Problem(422,'Choose an applicable human-reviewed criterion.')
    if(criterion.critical && (!input.gate||input.gate==="Failed"&&input.grade!==0||input.gate==="Passed"&&input.grade===null))throw new Problem(422,"Record the safety gate and its supporting grade.")
    if(input.gate==="Failed"&&!report.files.some(f=>"upload:"+f.id===input.artifact)&&!rev.sources.some(s=>s.reference===input.artifact&&s.kind!=="Research"))throw new Problem(422,"Select a retained observation or source that documents this critical failure.")
    if(input.criterion==="S3"&&input.gate==="Failed"&&!report.files.some(f=>"upload:"+f.id===input.artifact))throw new Problem(422,"A retained synthetic test artifact is required for a severe AI finding.")
    if(finding.conflict&&!input.resolve)throw new Problem(409,"Confirm the resolution and its reason after comparing both revisions.")
    const conflict=!finding.conflict&&finding.grade!==null&&input.grade!==null&&finding.grade!==input.grade&&!finding.evidence?.method.startsWith("Firsthand review by ")
    rev.at=iso();rev.note=reviewer.name+' reviewed '+input.criterion+'.'
    finding.grade=input.grade;finding.reason=input.grade===null?'Firsthand input recorded. Evidence remains insufficient.':input.observed
    finding.evidence={method:'Firsthand review by '+reviewer.name,reference:input.reference,observation:input.context+' — '+input.observed,strength:'Moderate',observedAt:rev.at}
    if(criterion.critical)finding.gate=input.gate
    if(input.artifact)finding.evidence.reference+=" · "+input.artifact
    finding.conflict=conflict
    if(conflict){finding.grade=null;if(criterion.critical)finding.gate="Unknown";rev.note+=" Reviewer proposed grade "+input.grade+"; the prior automated grade is preserved in revision "+input.version+".";finding.reason="Conflicting ratings require explicit reviewer resolution."}
    appendRevision(id,rev)
  }).immediate()
}
export function moderate(user:Actor|null,id:string,raw:unknown){
  const mod=requireRole(user,'moderator')
  const input=z.object({status:z.enum(['Approved','Declined']),reason:z.string().trim().min(1).max(500)}).parse(raw)
  db().transaction(()=>{
    const sub=db().prepare('SELECT * FROM submissions WHERE reportId=?').get(id) as Submission|undefined,row=readRow(id)
    if(!sub||!row)throw new Problem(404,'Submission unavailable.')
    if(sub.status===input.status&&sub.reason===input.reason)return
    if(sub.status!=='Pending')throw new Problem(409,'This submission already has a decision.')
    if(input.status==='Approved'){
      const tool=JSON.parse(row.body) as Tool
      const other=db().prepare('SELECT slug FROM tools WHERE listed=1 AND url=?').get(tool.url) as {slug:string}|undefined
      if(other)throw new Problem(409,'A listing already exists for this URL. Decline the duplicate.','/tools/'+other.slug)
      db().prepare('UPDATE tools SET listed=1 WHERE slug=?').run(row.slug)
    }
    db().prepare('UPDATE submissions SET status=?,reason=?,moderator=? WHERE reportId=?').run(input.status,input.reason,mod.id,id)
  }).immediate()
}
export function retry(user:Actor|null,id:string){
  const owner=requireRole(user,'teacher')
  db().transaction(()=>{
    const row=readRow(id);if(!row||row.owner!==owner.id)throw new Problem(404,'Report unavailable.')
    if(['queued','running'].includes(row.status))return
    if(!['preliminary','failed'].includes(row.status))throw new Problem(409,'This report is complete.')
    db().prepare("UPDATE evaluations SET status='queued',error='' WHERE id=?").run(id);db().prepare('INSERT INTO jobs(reportId) VALUES(?)').run(id)
  }).immediate()
}
