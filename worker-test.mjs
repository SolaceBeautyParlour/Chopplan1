import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from './src/worker.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('migrations/0001_init.sql','utf8'));
class St {constructor(s,args=[]){this.s=s;this.args=args}bind(...a){return new St(this.s,a)}async first(){return sql.prepare(this.s).get(...this.args)??null}async run(){let r=sql.prepare(this.s).run(...this.args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}}
const DB={prepare:s=>new St(s),async batch(st){sql.exec('BEGIN');try{let r=[];for(let s of st)r.push(await s.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}};
const env={DB,ASSETS:{fetch:()=>new Response('asset')}};
async function call(path,method='GET',data,session,origin='https://example.com'){let h={};if(method!=='GET'){h.Origin=origin;h['Content-Type']='application/json'}if(session)h.Cookie=session;let r=await worker.fetch(new Request('https://example.com'+path,{method,headers:h,body:data===undefined?undefined:JSON.stringify(data)}),env);return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
let credentials={email:'test@example.com',password:'long-password-123'};
assert.equal((await call('/api/health')).status,200);
assert.equal((await call('/api/register','POST',credentials,null,'https://evil.example')).status,403);
let reg=await call('/api/register','POST',credentials);assert.equal(reg.status,201);assert.ok(reg.cookie);
assert.equal((await call('/api/register','POST',credentials)).status,409);
assert.equal((await call('/api/login','POST',{...credentials,password:'wrong-password'})).status,401);
let login=await call('/api/login','POST',credentials);assert.equal(login.status,200);
assert.equal((await call('/api/me','GET',undefined,login.cookie)).body.user.email,credentials.email);
assert.equal((await call('/api/profile','PUT',{prefs:{budget:123}},login.cookie)).status,200);
assert.equal((await call('/api/me','GET',undefined,reg.cookie)).body.user.profile.prefs.budget,123);
assert.equal((await call('/api/profile','PUT',{prefs:{}},null)).status,401);
assert.equal((await call('/api/logout','POST',{},login.cookie)).status,200);
assert.equal((await call('/api/me','GET',undefined,login.cookie)).body.user,null);
assert.equal((await call('/api/forgot','POST',{email:credentials.email})).status,200);
assert.equal((await call('/api/account','DELETE',{},reg.cookie)).status,200);
assert.equal((await call('/api/me','GET',undefined,reg.cookie)).body.user,null);
console.log('Worker integration smoke tests passed (local SQLite D1 adapter).');
