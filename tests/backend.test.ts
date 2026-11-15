import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {db} from '../src/server/db'
import {login,actor} from '../src/server/auth'
import {submit,review,moderate,snapshot,retry,getReport,readRow,enqueueBaseline} from '../src/server/store'
import {claim,finish,work} from '../src/server/queue'
import {publicAddress} from '../src/server/sources'
import {emptyFindings} from '../src/lib/rubric'
const tmp=mkdtempSync(join(tmpdir(),'edux-test-'));process.env.EDUX_DB=join(tmp,'test.sqlite')
after(()=>{db().close();rmSync(tmp,{recursive:true,force:true})})
const teacher={id:'teacher',name:'Teacher',role:'teacher' as const},reviewer={id:'reviewer',name:'Reviewer',role:'reviewer' as const},mod={id:'moderator',name:'Moderator',role:'moderator' as const}
const data={name:'Classroom tool',category:'Science',url:'https://class.example/demo',ai:'No',age:'12–14',subject:'Physics',use:'Private lesson task'}
test('durable evaluation, fenced lease recovery, review, publication and public-only baseline',async()=>{
 const id=submit(teacher,data,[{name:'lesson.txt',data:Buffer.from('Private example')}],'first',true)
 assert.equal(submit(teacher,data,[{name:'lesson.txt',data:Buffer.from('Private example')}],'first',true),id)
 assert.throws(()=>submit(teacher,{...data,name:'Changed'},[],'first',true),/different input/)
 assert.equal(snapshot(null).tools.some(t=>t.name===data.name),false)
 const first=claim(10)!,next=claim(90011)!
 const revision={at:new Date().toISOString(),sources:[],limits:[],stages:{},version:'unreported',engine:'test fixture',note:'Fixture',findings:emptyFindings('No')}
 assert.equal(finish(first,revision),false);assert.equal(finish(next,revision),true);assert.equal(finish(next,revision),false)
 assert.throws(()=>review(teacher,id,{}),/cannot perform/)
 const input={criterion:'U3',context:'Teacher walkthrough',observed:'Completed task',reference:'Notes',grade:2,version:1}
 review(reviewer,id,input);assert.throws(()=>review(reviewer,id,input),/changed/)
 retry(teacher,id);await work()
 assert.equal(getReport(readRow(id)!).revisions.at(-1)!.findings.find(f=>f.id==='U3')?.grade,2)
 moderate(mod,id,{status:'Approved',reason:'Verified identity'});moderate(mod,id,{status:'Approved',reason:'Verified identity'})
 assert(snapshot(null).tools.some(t=>t.name===data.name));assert(!JSON.stringify(snapshot(null)).includes(data.use))
 assert.equal(snapshot(mod).reports.length,0)
 assert.throws(()=>submit(teacher,data,[],'duplicate',true),/already listed/)
 const publicId=enqueueBaseline(mod,id,{age:'8–11',subject:'Science',use:'Public test task'})
 await work();assert.equal(getReport(readRow(publicId)!).files.length,0)
 const publicView=JSON.stringify(snapshot(null));assert(publicView.includes('Public test task'));assert(!publicView.includes('Private example'));assert(!publicView.includes('Teacher walkthrough'))
})
test('session signatures, credential verification and non-public IP exclusions',()=>{
 const cookie=login('teacher','classroom-demo');assert.equal(actor(cookie)?.id,'teacher');assert.equal(actor(cookie.slice(0,-2)),null)
 assert.throws(()=>login('teacher','incorrect'),/account and password/)
 for(const ip of ['127.0.0.1','169.254.1.3','::1','::ffff:10.1.1.1','192.168.1.9'])assert.equal(publicAddress(ip),false)
})
