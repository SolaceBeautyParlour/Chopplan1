const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
// Workers Web Crypto supports PBKDF2 with 100,000 iterations. Versioned format for future upgrades.
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);return 'pbkdf2-sha256:100000:'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256))}
function equal(a,b){if(a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0}
const cookie=(t,age=2592000)=>`cp_session=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
const json=(status,data,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
const validPassword=p=>typeof p==='string'&&p.length>=10&&p.length<=128;
async function body(req){let reader=req.body?.getReader(),parts=[],size=0;if(!reader)return {};for(;;){let {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>200000){await reader.cancel();throw Error('size')}parts.push(value)}let bytes=new Uint8Array(size),offset=0;for(let part of parts){bytes.set(part,offset);offset+=part.length}return JSON.parse(new TextDecoder().decode(bytes)||'{}')}
async function limit(db,key,max,now){let row=await db.prepare(`INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count`).bind(key,now+600000,now,now).first();return row.count<=max}
async function session(db,req){let t=req.headers.get('Cookie')?.match(/(?:^|;\s*)cp_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!t)return null;return db.prepare('SELECT u.id,u.email,u.profile FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?').bind(await digest(t),Date.now()).first()}
async function issue(db,id){let t=random();await db.prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)').bind(await digest(t),id,Date.now()+2592000000).run();return cookie(t)}
export default {async fetch(req,env){let url=new URL(req.url),path=url.pathname,db=env.DB,now=Date.now();
if(!path.startsWith('/api/')){let r=await env.ASSETS.fetch(req);let h=new Headers(r.headers);h.set('X-Content-Type-Options','nosniff');h.set('X-Frame-Options','DENY');h.set('Referrer-Policy','no-referrer');h.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');h.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");return new Response(r.body,{status:r.status,headers:h})}
try{
if(req.method!=='GET'){if(req.headers.get('Origin')!==url.origin)return json(403,{error:'Invalid origin'});if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json(415,{error:'JSON required'})}
if(path==='/api/health'&&req.method==='GET'){await db.prepare('SELECT 1').first();return json(200,{ok:true})}
let u=await session(db,req);
if(path==='/api/me'&&req.method==='GET')return json(200,{user:u?{email:u.email,profile:JSON.parse(u.profile)}:null});
if(['/api/login','/api/register','/api/forgot','/api/reset'].includes(path)&&req.method==='POST'){
let ip=req.headers.get('CF-Connecting-IP')||'unknown';let key=await digest(path+':'+ip);if(!await limit(db,key,path==='/api/forgot'?5:30,now))return json(429,{error:'Too many attempts; try later'});
let b=await body(req);if(!b||typeof b!=='object'||Array.isArray(b))return json(400,{error:'Invalid request'});
if(path==='/api/reset'){
if(typeof b.token!=='string'||!/^[a-f0-9]{64}$/.test(b.token)||!validPassword(b.password))return json(400,{error:'Invalid reset or password'});
let token=await digest(b.token),row=await db.prepare('SELECT user_id FROM resets WHERE token=? AND expires>?').bind(token,now).first();if(!row)return json(400,{error:'Reset link expired or invalid'});
let salt=random(),hash=await passwordHash(b.password,salt);
// Conditional update and token deletion are atomic in a D1 batch; a reused token cannot update the password.
let results=await db.batch([db.prepare('UPDATE users SET salt=?,hash=? WHERE id=? AND EXISTS(SELECT 1 FROM resets WHERE token=? AND user_id=users.id AND expires>?)').bind(salt,hash,row.user_id,token,now),db.prepare('DELETE FROM sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM resets WHERE token=? AND expires>?)').bind(row.user_id,token,now),db.prepare('DELETE FROM resets WHERE user_id=? AND EXISTS(SELECT 1 FROM resets WHERE token=? AND expires>?)').bind(row.user_id,token,now)]);if(!results[0].meta.changes)return json(400,{error:'Reset link expired or invalid'});return json(200,{ok:true})}
let email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
if(path==='/api/forgot'){
let row=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
if(row&&env.RESEND_API_KEY&&env.MAIL_FROM){let t=random(),h=await digest(t);await db.batch([db.prepare('DELETE FROM resets WHERE user_id=?').bind(row.id),db.prepare('INSERT INTO resets VALUES(?,?,?)').bind(h,row.id,now+1800000)]);try{let r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.MAIL_FROM,to:[email],subject:'ChopPlan password reset',text:'Reset your password within 30 minutes: '+url.origin+'/?reset='+t})});if(!r.ok)throw Error('mail')}catch{await db.prepare('DELETE FROM resets WHERE token=?').bind(h).run();console.error('Reset email delivery failed')}}return json(200,{ok:true})}
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!validPassword(b.password))return json(400,{error:'Use a valid email and password of 10–128 characters'});
if(path==='/api/login'&&!await limit(db,await digest('account:'+email),10,now))return json(429,{error:'Too many attempts; try later'});
let row=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
if(path==='/api/register'){if(row)return json(409,{error:'Account already exists'});let salt=random(),hash=await passwordHash(b.password,salt);let result=await db.prepare('INSERT OR IGNORE INTO users(email,salt,hash) VALUES(?,?,?)').bind(email,salt,hash).run();if(!result.meta.changes)return json(409,{error:'Account already exists'});let c=await issue(db,result.meta.last_row_id);return json(201,{user:{email,profile:{}}},{'Set-Cookie':c})}
let salt=row?.salt||'invalid-account',hash=await passwordHash(b.password,salt);if(!row||!equal(hash,row.hash))return json(401,{error:'Invalid credentials'});return json(200,{user:{email,profile:JSON.parse(row.profile)}},{'Set-Cookie':await issue(db,row.id)})}
if(path==='/api/logout'&&req.method==='POST'){let t=req.headers.get('Cookie')?.match(/(?:^|;\s*)cp_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(t)await db.prepare('DELETE FROM sessions WHERE token=?').bind(await digest(t)).run();return json(200,{ok:true},{'Set-Cookie':cookie('',0)})}
if(path==='/api/profile'&&req.method==='PUT'){if(!u)return json(401,{error:'Sign in first'});let p=await body(req);if(!p||typeof p!=='object'||Array.isArray(p)||!p.prefs||typeof p.prefs!=='object'||Array.isArray(p.prefs))return json(400,{error:'Invalid profile'});// Reject writes based on an older copy so one device cannot silently overwrite another.
let base=Number.isInteger(p.rev)&&p.rev>=0?p.rev:0,rev=base+1;let saved=await db.prepare("UPDATE users SET profile=? WHERE id=? AND COALESCE(json_extract(profile,'$.rev'),0)=?").bind(JSON.stringify({...p,rev}),u.id,base).run();if(!saved.meta.changes)return json(409,{error:'Profile changed on another device'});return json(200,{ok:true,rev})}
if(path==='/api/account'&&req.method==='DELETE'){if(!u)return json(401,{error:'Sign in first'});await db.prepare('DELETE FROM users WHERE id=?').bind(u.id).run();return json(200,{ok:true},{'Set-Cookie':cookie('',0)})}
return json(404,{error:'Not found'});
}catch{console.error('Request could not be processed');return json(400,{error:'Request could not be processed'})}
}};
