import {NextRequest,NextResponse} from 'next/server'
import {z} from 'zod'
import {actor,checkOrigin,cookieName,login,revoke,requireRole} from '@/server/auth'
import {db,hosted,localPasswords,Problem} from '@/server/db'
import {accessible,enqueueBaseline,getReport,moderate,readRow,retry,review,snapshot,submit,type InputFile} from '@/server/store'
export const runtime='nodejs'
export const dynamic='force-dynamic'
type Params={params:Promise<{path:string[]}>}
function json(body:unknown,status=200){return NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})}
async function parse(req:NextRequest,submission:boolean){
  const limit=submission?16*1024*1024:32*1024
  if(Number(req.headers.get('content-length'))>limit)throw new Problem(413,'Request too large.')
  const reader=req.body?.getReader();if(!reader)throw new Problem(422,'Request body required.')
  let size=0;const chunks:Uint8Array[]=[]
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new Problem(413,'Request too large.')}chunks.push(value)}
  const bytes=Buffer.concat(chunks)
  const files:InputFile[]=[]
  try{
    const type=req.headers.get('content-type')||''
    if(type.startsWith('application/json')){const data=z.record(z.string(),z.unknown()).parse(JSON.parse(bytes.toString()));return {data,files}}
    if(!type.startsWith('multipart/form-data')||!submission)throw new Problem(415,'Use JSON or a submission form.')
    const form=await new Response(new Uint8Array(bytes),{headers:{'content-type':type}}).formData()
    const data:Record<string,unknown>={}
    for(const [key,v] of form){if(typeof v==='string'){data[key]=v;continue}
      if(!v.name)continue
      if(key!=='files'||files.length>=3||v.size>5*1024*1024||!v.size)throw new Problem(422,'Choose up to three non-empty files of at most 5 MB each.')
      const name=v.name.split(/[\\/]/).pop()!.slice(0,200),buf=Buffer.from(await v.arrayBuffer())
      if(/\.pdf$/i.test(name)){if(buf.subarray(0,5).toString()!=='%PDF-'||!buf.subarray(-2048).includes('%%EOF'))throw new Problem(422,'Invalid PDF file.')}
      else if(/\.(txt|md)$/i.test(name)){const text=new TextDecoder('utf-8',{fatal:true}).decode(buf);if(/[\x00-\x08\x0e-\x1f]/.test(text))throw new Problem(422,'Text uploads must contain readable UTF-8 text.')}
      else throw new Problem(422,'Supported file types are TXT, Markdown and PDF.')
      files.push({name,data:buf})
    }
    if(files.length&&data.attest!=='on')throw new Problem(422,'Confirm that files contain no identifiable pupil data.')
    return {data,files}
  }catch(e){if(e instanceof Problem)throw e;throw new Problem(422,'Invalid request body or file encoding.')}
}
async function handle(req:NextRequest,{params}:Params){
  try{
    checkOrigin(req);const path=(await params).path, [resource,id,action]=path
    const cookie=req.cookies.get(cookieName)?.value,user=actor(cookie)
    if(req.method==='GET'){
      if(path.join('/')==='workspace')return json(snapshot(user))
      if(resource==='evaluations'&&path.length===2){const row=readRow(id);if(!row||!accessible(row,user))throw new Problem(404,'Report unavailable.');return json(getReport(row))}
    }
    if(req.method==='POST'){
      if(resource==='session' && path.length===2){
        if(id==='logout'){revoke(cookie);const res=json({ok:true});res.cookies.delete(cookieName);return res}
        if(id==='login'){
          const {data}=await parse(req,false)
          const {account,password}=z.object({account:z.string().max(80),password:z.string().max(256).optional()}).parse(data)
          const localDemo=!hosted&&data.demo===true
          const token=login(account,localDemo?localPasswords[account]||'':password||'')
          revoke(cookie);const res=json({ok:true});res.cookies.set(cookieName,token,{httpOnly:true,sameSite:'lax',secure:hosted,path:'/',maxAge:86400});return res
        }
      }
      if((resource==='submissions'||resource==='evaluations')&&path.length===1){
        requireRole(user,'teacher');const {data,files}=await parse(req,resource==='submissions')
        const reportId=submit(user,data,files,req.headers.get('Idempotency-Key')||String(data.idempotencyKey||''),resource==='submissions')
        return json({id:reportId,url:'/evaluations/'+reportId},resource==='submissions'?201:202)
      }
      if(path.length===3 && resource==='evaluations' && action==='retry'){retry(user,id);return json({id},202)}
      if(path.length===3 && resource==='evaluations' && action==='reviews'){requireRole(user,'reviewer');review(user,id,(await parse(req,false)).data);return json({id},201)}
      if(path.length===3 && resource==='submissions' && action==='baseline'){requireRole(user,'moderator');const run=enqueueBaseline(user,id,(await parse(req,false)).data);return json({id:run},202)}
      if(path.length===3 && resource==='submissions' && action==='moderation'){requireRole(user,'moderator');moderate(user,id,(await parse(req,false)).data);return json({id})}
    }
    if(req.method==='DELETE'&&resource==='uploads'&&path.length===2){
      const teacher=requireRole(user,'teacher')
      const deleted=db().prepare('DELETE FROM uploads WHERE id=? AND reportId IN (SELECT id FROM evaluations WHERE owner=?)').run(id,teacher.id).changes
      if(!deleted)throw new Problem(404,'Upload unavailable.');return json({ok:true})
    }
    throw new Problem(404,'Resource unavailable.')
  }catch(e){if(e instanceof Problem)return json({error:e.message,href:e.href},e.status);if(e instanceof z.ZodError)return json({error:'Check '+e.issues.map(i=>i.path.join('.')||'input').join(', ')+'.'},422);console.error('EduX API failure',e instanceof Error?e.name:'Error');return json({error:'The server could not complete this request.'},500)}
}
export {handle as GET,handle as POST,handle as DELETE}
