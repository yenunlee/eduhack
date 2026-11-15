import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('..',import.meta.url))
const production=process.argv[2]==='start',args=process.argv.slice(3)
const run=(entry)=>spawn(process.execPath,entry,{cwd:root,stdio:'inherit',env:process.env})
const children=[run(['--env-file-if-exists=.env.local','--import','tsx','scripts/worker.ts']),run(['node_modules/next/dist/bin/next',production?'start':'dev','--hostname','127.0.0.1',...args])]
let stopping=false
function stop(code){if(stopping)return;stopping=true;for(const child of children)child.kill('SIGTERM');process.exitCode=code}
for(const child of children)child.once('exit',(code)=>stop(code??0))
process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0))
