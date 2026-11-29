import {createHash,randomBytes,randomUUID} from 'node:crypto';
import * as repo from './repository.ts';
import {requireValue} from '../../shared/http.ts';
const columns=new Set((repo.db.prepare('PRAGMA table_info(sessions)').all() as {name:string}[]).map(c=>c.name));
if(!columns.has('professor_until'))repo.db.exec('ALTER TABLE sessions ADD COLUMN professor_until INTEGER NOT NULL DEFAULT 0');
if(!columns.has('professor_epoch'))repo.db.exec("ALTER TABLE sessions ADD COLUMN professor_epoch TEXT NOT NULL DEFAULT ''");
repo.db.exec('CREATE TABLE IF NOT EXISTS recovery_codes(hash TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL)');
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
let epoch='';
// A fresh server epoch also prevents an old grant reviving if a previous code is restored.
export function configureProfessor(_code:string){epoch=randomUUID();}
export function currentSession(id:string|undefined){const s=repo.session(id);if(!s)return undefined;const row=repo.db.prepare('SELECT professor_until,professor_epoch FROM sessions WHERE id=?').get(s.id) as {professor_until:number;professor_epoch:string};if(s.professor&&(row.professor_until<=Date.now()||row.professor_epoch!==epoch)){repo.db.prepare('UPDATE sessions SET professor=0,professor_until=0,professor_epoch=\'\' WHERE id=?').run(s.id);s.professor=0;}return s;}
export function grantProfessor(s:repo.Session){const until=Date.now()+15*60*1000;repo.db.prepare('UPDATE sessions SET professor=1,professor_until=?,professor_epoch=? WHERE id=?').run(until,epoch,s.id);return until;}
export function professorUntil(s:repo.Session){return (repo.db.prepare('SELECT professor_until FROM sessions WHERE id=? AND professor=1').get(s.id) as any)?.professor_until??null;}
export function recoveryAvailable(s:repo.Session){return !!repo.db.prepare('SELECT 1 FROM recovery_codes WHERE owner=?').get(s.owner);}
export function recoveryCode(s:repo.Session){const code='UGA-'+randomBytes(24).toString('base64url');repo.db.prepare('INSERT INTO recovery_codes VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET hash=excluded.hash,created_at=excluded.created_at').run(hash(code),s.owner,new Date().toISOString());return code;}
export function revokeSession(s:repo.Session){repo.db.prepare('DELETE FROM sessions WHERE id=?').run(s.id);}
export function recoverOwner(code:unknown){requireValue(typeof code==='string'&&code.length<=100,'Introduce tu código de recuperación.');const row=repo.db.prepare('SELECT owner FROM recovery_codes WHERE hash=?').get(hash(code.trim())) as {owner:string}|undefined;requireValue(row,'Código de recuperación incorrecto o ya utilizado.',403);const s={id:randomUUID(),owner:row.owner,csrf:randomUUID(),professor:0};repo.db.exec('BEGIN IMMEDIATE');try{repo.db.prepare('DELETE FROM recovery_codes WHERE owner=?').run(row.owner);repo.db.prepare('DELETE FROM sessions WHERE owner=?').run(row.owner);repo.db.prepare('INSERT INTO sessions(id,owner,csrf,professor) VALUES(?,?,?,0)').run(s.id,s.owner,s.csrf);repo.db.exec('COMMIT');}catch(e){repo.db.exec('ROLLBACK');throw e;}return s;}
