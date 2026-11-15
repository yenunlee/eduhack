import {randomUUID} from 'node:crypto'
import {db} from './db'
import {appendRevision,getReport,readRow} from './store'
import type {Revision} from '../lib/contracts'
export function claim(now=Date.now()){
  return db().transaction(()=>{
    const row=db().prepare('SELECT reportId FROM jobs WHERE lease<=? AND available<=? ORDER BY rowid LIMIT 1').get(now,now) as {reportId:string}|undefined
    if(!row)return
    const token=randomUUID();db().prepare('UPDATE jobs SET token=?,lease=? WHERE reportId=?').run(token,now+90000,row.reportId)
    db().prepare("UPDATE evaluations SET status='running' WHERE id=?").run(row.reportId)
    return {...row,token}
  }).immediate()
}
export function finish(job:{reportId:string;token:string},result:Revision|Error){
  return db().transaction(()=>{
    if(!db().prepare('DELETE FROM jobs WHERE reportId=? AND token=?').run(job.reportId,job.token).changes)return false
    if(result instanceof Error)db().prepare("UPDATE evaluations SET status='failed',error=? WHERE id=?").run('Evaluation could not be saved or validated. Retry the run.',job.reportId)
    else appendRevision(job.reportId,result)
    return true
  }).immediate()
}
export async function work(){
  const job=claim();if(!job)return false
  const heartbeat=setInterval(()=>db().prepare('UPDATE jobs SET lease=? WHERE reportId=? AND token=?').run(Date.now()+90000,job.reportId,job.token),20000)
  try{const {evaluate}=await import('./evaluate');const r=getReport(readRow(job.reportId)!);finish(job,await evaluate(r))}
  catch(error){console.error('Evaluation failed',job.reportId,error instanceof Error?error.name:'Error');finish(job,new Error('Evaluation failed'))}
  finally{clearInterval(heartbeat)}
  return true
}
