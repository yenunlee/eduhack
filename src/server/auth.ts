import {createHmac,createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {db,hosted,Problem} from './db'
import type {Actor} from '../lib/contracts'
export const cookieName='edux_session'
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
function sign(token:string){const row=db().prepare("SELECT value FROM settings WHERE key='sessionKey'").get() as {value:string};return createHmac('sha256',row.value).update(token).digest('hex')}
function equal(a:string,b:string){const first=Buffer.from(a),second=Buffer.from(b);return first.length===second.length&&timingSafeEqual(first,second)}
export function actor(cookie?:string):Actor|null{
  if(!cookie || !/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(cookie))return null
  const [token,sig]=cookie.split('.')
  if(!equal(sign(token),sig))return null
  return db().prepare('SELECT u.id,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>?').get(hash(token),Date.now()) as Actor||null
}
export function revoke(cookie?:string){if(cookie)db().prepare('DELETE FROM sessions WHERE hash=?').run(hash(cookie.split('.')[0]))}
export function login(id:string,password:string){
  const u=db().prepare('SELECT salt,hash FROM users WHERE id=?').get(id) as {salt:string;hash:string}|undefined
  if(!equal(scryptSync(password,u?.salt||'unused-salt',32).toString('hex'),u?.hash||'')||!u)throw new Problem(401,'Check your account and password.')
  const token=randomBytes(32).toString('hex')
  db().prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),id,Date.now()+86400000)
  return token+'.'+sign(token)
}
export function requireRole(user:Actor|null,role:Actor['role']){if(!user)throw new Problem(401,'Sign in to continue.');if(user.role!==role)throw new Problem(403,'This account cannot perform that action.');return user}
export function checkOrigin(req:Request){
  const authority=req.headers.get("host")||new URL(req.url).host
  const origin=hosted?new URL(process.env.EDUX_PUBLIC_ORIGIN||"http://invalid"):new URL("http://"+authority)
  if(hosted && (origin.protocol!=="https:"||authority!==origin.host))throw new Problem(403,"Use the configured HTTPS origin.")
  if(!hosted && !["localhost","127.0.0.1","[::1]"].includes(origin.hostname))throw new Problem(403,"Configure hosted mode for remote access.")
  if(req.method!=="GET"&&req.headers.has("origin")&&req.headers.get("origin")!==origin.origin)throw new Problem(403,"Invalid request origin.")
}
