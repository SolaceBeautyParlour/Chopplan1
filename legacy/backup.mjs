// Run on the host with the same DATA_DIR as the app. Store backups off-host securely.
import {DatabaseSync} from 'node:sqlite';
import {resolve,join} from 'node:path';
import {mkdirSync,existsSync,chmodSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const dir=resolve(process.env.DATA_DIR||join(root,'storage'));
const source=join(dir,'chopplan.sqlite');
if(!existsSync(source))throw Error('Database not found: '+source);
const out=resolve(process.env.BACKUP_DIR||join(dir,'backups'));mkdirSync(out,{recursive:true,mode:0o700});
const dest=join(out,'chopplan-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite');
const db=new DatabaseSync(source);try{db.prepare('VACUUM INTO ?').run(dest)}finally{db.close()}
chmodSync(dest,0o600);const check=new DatabaseSync(dest,{readOnly:true});try{const r=check.prepare('PRAGMA integrity_check').get();if(r.integrity_check!=='ok')throw Error('Backup integrity check failed')}finally{check.close()}
console.log('Verified backup:',dest);
