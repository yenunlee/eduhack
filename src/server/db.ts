import Database from 'better-sqlite3'
import {mkdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {randomBytes,scryptSync} from 'node:crypto'
import {catalogue} from '../lib/catalogue'
export const hosted=process.env.EDUX_HOSTED==='1'
export const localPasswords:Record<string,string>={teacher:'classroom-demo',teacher2:'classroom-two',reviewer:'review-demo',moderator:'catalogue-demo'}
let connection:Database.Database|undefined
export function db(){
  if(connection)return connection
  const path=resolve(/* turbopackIgnore: true */ process.env.EDUX_DB||'.data/edux.sqlite')
  mkdirSync(dirname(path),{recursive:true,mode:0o700})
  const d=new Database(path)
  d.pragma('busy_timeout = 5000');d.pragma('journal_mode = WAL');d.pragma('foreign_keys = ON')
  d.transaction(()=>{
    d.exec(`
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,role TEXT NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS tools(slug TEXT PRIMARY KEY,url TEXT,body TEXT NOT NULL,listed INTEGER NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS listed_url ON tools(url) WHERE listed=1 AND url IS NOT NULL;
      CREATE TABLE IF NOT EXISTS evaluations(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),reviewer TEXT REFERENCES users(id),slug TEXT NOT NULL REFERENCES tools(slug),context TEXT NOT NULL,status TEXT NOT NULL,created TEXT NOT NULL,error TEXT NOT NULL DEFAULT '',requestKey TEXT NOT NULL,digest TEXT NOT NULL,UNIQUE(owner,requestKey));
      CREATE INDEX IF NOT EXISTS evaluation_owner ON evaluations(owner,created);
      CREATE TABLE IF NOT EXISTS submissions(reportId TEXT PRIMARY KEY REFERENCES evaluations(id),status TEXT NOT NULL,reason TEXT NOT NULL DEFAULT '',moderator TEXT);
      CREATE TABLE IF NOT EXISTS revisions(reportId TEXT NOT NULL REFERENCES evaluations(id),number INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(reportId,number));
      CREATE TABLE IF NOT EXISTS jobs(reportId TEXT PRIMARY KEY REFERENCES evaluations(id),token TEXT,lease INTEGER NOT NULL DEFAULT 0,available INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS uploads(id TEXT PRIMARY KEY,reportId TEXT NOT NULL REFERENCES evaluations(id),name TEXT NOT NULL,data BLOB NOT NULL,expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS baselines(reportId TEXT PRIMARY KEY REFERENCES evaluations(id),slug TEXT NOT NULL REFERENCES tools(slug));
      PRAGMA user_version=2;
    `)
    d.prepare("INSERT OR IGNORE INTO settings VALUES('sessionKey',?)").run(randomBytes(32).toString('hex'))
    const add=d.prepare('INSERT INTO users VALUES(?,?,?,?,?)')
    for(const id of Object.keys(localPasswords)){
      const password=process.env['EDUX_'+id.toUpperCase()+'_PASSWORD']||(!hosted?localPasswords[id]:'')
      if(hosted && (password.length<12 || Object.values(localPasswords).includes(password)))throw Error('Set unique non-demo account passwords of at least 12 characters for hosted use.')
      const user=d.prepare('SELECT salt,hash FROM users WHERE id=?').get(id) as {salt:string;hash:string}|undefined
      if(user){if(hosted && scryptSync(password,user.salt,32).toString('hex')!==user.hash)throw Error('Hosted accounts must match the configured passwords. Seed a dedicated hosted database.');continue}
      const salt=randomBytes(16).toString('hex')
      add.run(id,id,id.startsWith('teacher')?'teacher':id,salt,scryptSync(password,salt,32).toString('hex'))
    }
    const seed=d.prepare('INSERT OR IGNORE INTO tools VALUES(?,NULL,?,1)')
    for(const tool of catalogue)seed.run(tool.slug,JSON.stringify(tool))
  }).immediate()
  connection=d;return d
}
export const iso=()=>new Date().toISOString()
export class Problem extends Error{constructor(public status:number,message:string,public href?:string){super(message)}}
