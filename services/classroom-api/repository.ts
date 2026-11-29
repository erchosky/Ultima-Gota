import { IMPLEMENTED_CHAPTERS } from '../../shared/campaign.ts';
import { randomUUID } from 'node:crypto';
import { classroomData, openDatabase } from '../../shared/runtime.ts';
import { requireValue } from '../../shared/http.ts';
import type { Campaign } from '../../shared/types.ts';
export const db=openDatabase(classroomData);
db.exec(`CREATE TABLE IF NOT EXISTS owners(id TEXT PRIMARY KEY,active TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,owner TEXT NOT NULL,csrf TEXT NOT NULL,professor INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY,owner TEXT NOT NULL,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY,owner TEXT NOT NULL,campaign TEXT NOT NULL,generation INTEGER NOT NULL,data TEXT NOT NULL,reason TEXT NOT NULL);`);
db.exec('CREATE INDEX IF NOT EXISTS snapshots_owner ON snapshots(owner)');
const snapshotColumns=new Set((db.prepare('PRAGMA table_info(snapshots)').all() as {name:string}[]).map(c=>c.name));
if(!snapshotColumns.has('created_at'))db.exec("ALTER TABLE snapshots ADD COLUMN created_at TEXT NOT NULL DEFAULT ''");
for(const [name,type]of [['alias',"TEXT NOT NULL DEFAULT ''"],['completed','INTEGER NOT NULL DEFAULT 0'],['note_count','INTEGER NOT NULL DEFAULT 0']])if(!snapshotColumns.has(name))db.exec(`ALTER TABLE snapshots ADD COLUMN ${name} ${type}`);
// Index legacy backup summaries once, rather than parsing every backup on each workspace read.
for(const row of db.prepare("SELECT id,data FROM snapshots WHERE alias='' ").all() as {id:string;data:string}[]){try{const c=JSON.parse(row.data) as Campaign;db.prepare("UPDATE snapshots SET alias=?,completed=?,note_count=?,created_at=CASE WHEN created_at='' THEN ? ELSE created_at END WHERE id=?").run(c.alias,Object.values(c.entries).filter(e=>e.completed).length,c.notes.length,c.createdAt,row.id);}catch{}}
export interface Session {id:string;owner:string;csrf:string;professor:number}
export function freshCampaign(alias='Aprendiz'):Campaign {return {id:randomUUID(),generation:1,alias,createdAt:new Date().toISOString(),archived:false,entries:{},notes:[],patches:[]};}
export function save(owner:string,c:Campaign){db.prepare('INSERT INTO campaigns VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data WHERE owner=excluded.owner').run(c.id,owner,JSON.stringify(c));}
export function createSession():Session {
  const owner=randomUUID(),c=freshCampaign(); const s={id:randomUUID(),owner,csrf:randomUUID(),professor:0};
  db.exec('BEGIN IMMEDIATE');try {save(owner,c);db.prepare('INSERT INTO owners VALUES(?,?)').run(owner,c.id);db.prepare('INSERT INTO sessions(id,owner,csrf,professor) VALUES(?,?,?,0)').run(s.id,owner,s.csrf);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}return s;
}
export function session(id:string|undefined):Session|undefined {return id?db.prepare('SELECT * FROM sessions WHERE id=?').get(id) as unknown as Session|undefined:undefined;}
export function campaign(s:Session):Campaign {
  const row=db.prepare('SELECT c.data FROM campaigns c JOIN owners o ON c.id=o.active WHERE o.id=? AND c.owner=?').get(s.owner,s.owner) as {data:string}|undefined;
  requireValue(row,'No se encuentra la campaña. Abre el diagnóstico.',409);return JSON.parse(row.data);
}
export function allCampaigns(s:Session):Campaign[] {return (db.prepare('SELECT data FROM campaigns WHERE owner=?').all(s.owner) as {data:string}[]).map(r=>JSON.parse(r.data));}
/** Las copias automáticas incluyen el historial de todas las temporadas, incluso si están vacías. */
export function snapshotSeasons(c: Pick<Campaign, 'id' | 'generation'>) {
  const seasons: Record<string, {level:number;data:unknown}[]> = {};
  for (const [name, table] of Object.entries({two:'season_two',three:'season_three',four:'season_four',five:'season_five',six:'season_six'})) {
    const exists=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table);
    seasons[name]=exists ? (db.prepare(`SELECT level,data FROM ${table} WHERE campaign=? AND generation=? ORDER BY level`).all(c.id,c.generation) as {level:number;data:string}[]).map(r=>({level:r.level,data:JSON.parse(r.data)})) : [];
  }
  return seasons;
}
export function snapshot(s:Session,c:Campaign,reason:string) {db.prepare('INSERT INTO snapshots(id,owner,campaign,generation,data,reason,created_at,alias,completed,note_count) VALUES(?,?,?,?,?,?,?,?,?,?)').run(randomUUID(),s.owner,c.id,c.generation,JSON.stringify({...c, snapshotVersion:2,seasons:snapshotSeasons(c)}),reason,new Date().toISOString(),c.alias,Object.values(c.entries).filter(e=>e.completed).length,c.notes.length);db.prepare('DELETE FROM snapshots WHERE owner=? AND id NOT IN (SELECT id FROM snapshots WHERE owner=? ORDER BY rowid DESC LIMIT 20)').run(s.owner,s.owner);}
export function activate(s:Session,c:Campaign) {
  db.exec('BEGIN IMMEDIATE');try {const old=campaign(s);old.archived=true;save(s.owner,old);c.archived=false;save(s.owner,c);db.prepare('UPDATE owners SET active=? WHERE id=?').run(c.id,s.owner);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
}
export function activeChapter(c:Campaign) {for(let n=1;n<=IMPLEMENTED_CHAPTERS;n++)if(!c.entries[n]?.completed)return n;return IMPLEMENTED_CHAPTERS+1;}
export function entry(c:Campaign,n:number){return c.entries[n]??={hints:[]};}

export function snapshots(s:Session){return db.prepare('SELECT id,alias,created_at AS createdAt,reason,completed,note_count AS notes FROM snapshots WHERE owner=? ORDER BY rowid DESC LIMIT 20').all(s.owner) as {id:string;alias:string;createdAt:string;reason:string;completed:number;notes:number}[];}
export function snapshotData(s:Session,id:unknown){requireValue(typeof id==='string','Selecciona una copia.');const row=db.prepare('SELECT data FROM snapshots WHERE owner=? AND id=?').get(s.owner,id) as {data:string}|undefined;requireValue(row,'Esa copia no pertenece a tu escritorio.',404);return JSON.parse(row.data);}
