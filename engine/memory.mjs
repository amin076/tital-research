import {DatabaseSync} from 'node:sqlite';
export function openMemory(file){
 const db=new DatabaseSync(file);
 db.exec('CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,k TEXT NOT NULL,data TEXT NOT NULL,approved INTEGER DEFAULT 0); CREATE INDEX IF NOT EXISTS by_topic ON runs(k)');
 return {
  record(r){db.prepare('INSERT INTO runs(id,k,data) VALUES(?,?,?)').run(r.id,r.key,JSON.stringify(r))},
  get(id){return JSON.parse(db.prepare('SELECT data FROM runs WHERE id=?').get(id)?.data??'null')},
  approve(id){
   if(!this.get(id)?.reflection)throw Error('No lesson');
   db.prepare('UPDATE runs SET approved=1 WHERE id=?').run(id)
  },
  recall(k){return db.prepare('SELECT data,approved FROM runs WHERE k=? ORDER BY rowid DESC LIMIT 4').all(k).map(x=>{
   const r=JSON.parse(x.data);return {id:r.id,status:r.status,gap:r.reflection?.gap,previousTest:r.observation,lesson:x.approved?r.reflection?.lesson:undefined}
  })},
  close(){db.close()}
 }
}
