import {setTimeout as wait} from 'node:timers/promises'
import {db} from '../src/server/db'
import {work} from '../src/server/queue'
async function main(){db();console.log('EduX evaluation worker ready.');let stop=false
process.on('SIGINT',()=>{stop=true});process.on('SIGTERM',()=>{stop=true});let cleanup=0
do{if(Date.now()>cleanup){db().prepare('DELETE FROM uploads WHERE expires<=?').run(Date.now());db().prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());cleanup=Date.now()+60000}
if(!await work())await wait(500)}while(!stop&&!process.argv.includes('--once'))}
main().catch(e=>{console.error(e.message);process.exitCode=1})
