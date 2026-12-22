import { DatabaseSync } from 'node:sqlite';
import { mkdir, open } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

// A separate transaction holds the single-host writer slot across provider
// calls. The state DB commits each reservation independently of that lock.
export async function withDatabase(file, fn, runId) {
  file = resolve(file);
  await mkdir(dirname(file), {recursive:true, mode:0o700});
  const guard = new DatabaseSync(file+'.writer');
  let db;
  try {
    guard.exec('BEGIN IMMEDIATE');
    await (await open(file,'a',0o600)).close();
    db = new DatabaseSync(file);
    db.exec(`PRAGMA synchronous=FULL;
      CREATE TABLE IF NOT EXISTS director (id INTEGER PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS history (id TEXT UNIQUE NOT NULL, data TEXT NOT NULL, pending INTEGER NOT NULL, running INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS unfinished ON history(running) WHERE running=1;`);
    const row = db.prepare('SELECT data FROM director WHERE id=1').get();
    const state = row ? JSON.parse(row.data) : null;
    if (state) {
      const rows = db.prepare('SELECT data,pending FROM history ORDER BY rowid DESC LIMIT ?')
        .all(Math.max(0,Math.min(5,state.policy.maxRuns-state.policy.tasksPerTick))).reverse();
      const interrupted=db.prepare("SELECT data,pending FROM history WHERE running=1").all();
      for(const r of interrupted)if(!rows.some(x=>x.data===r.data))rows.push(r);
      if (runId) {
        const requested = db.prepare('SELECT data,pending FROM history WHERE id=?').get(runId);
        if (requested && !rows.some(r=>r.data===requested.data)) rows.unshift(requested);
      }
      state.runs = rows.map(r=>JSON.parse(r.data));
      const totals=db.prepare('SELECT count(*) AS n, coalesce(sum(pending),0) AS p FROM history').get();
      state.archivedRuns=totals.n-rows.length;
      state.archivedPending=totals.p-rows.reduce((n,r)=>n+r.pending,0);
    }
    const write=db.prepare('INSERT OR REPLACE INTO director VALUES(1,?)');
    const upsert=db.prepare('INSERT INTO history VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,pending=excluded.pending,running=excluded.running');
    const cache=new Map(state?.runs.map(r=>[r.id,JSON.stringify(r)]));
    async function save({runs, archivedRuns, archivedPending, ...rest}) {
      db.exec('BEGIN IMMEDIATE');
      try {
        write.run(JSON.stringify(rest));
        const changed=[];
        for(const run of runs){
          const data=JSON.stringify(run);
          if(cache.get(run.id)===data)continue;
          const pending=run.findings?.filter(f=>f.humanStatus==='PENDING').length??0;
          upsert.run(run.id,data,pending,Number(run.status==='RUNNING'));
          changed.push([run.id,data]);
        }
        db.exec('COMMIT');
        for(const [id,data] of changed)cache.set(id,data);
      } catch(error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
    return await fn(state,save,async id=>{
      const row=db.prepare("SELECT data FROM history WHERE id=?").get(id);
      return row?JSON.parse(row.data):undefined;
    });
  } finally {
    try { db?.close(); } finally { guard.close(); }
  }
}

// Read one consistent snapshot without taking the worker slot.
export function readSnapshot(path,route) {
  const db=new DatabaseSync(path,{readOnly:true});
  try {
    db.exec('BEGIN');
    const state=JSON.parse(db.prepare('SELECT data FROM director WHERE id=1').get().data);
    state.runs=[];
    if(route==='/v1/runs'){
      state.runs=db.prepare('SELECT data FROM history ORDER BY rowid').all().map(r=>JSON.parse(r.data));
    } else if(route.startsWith('/v1/runs/')){
      const row=db.prepare('SELECT data FROM history WHERE id=?').get(route.slice('/v1/runs/'.length));
      if(row)state.runs.push(JSON.parse(row.data));
    } else {
      const sums=db.prepare('SELECT count(*) AS n, coalesce(sum(pending),0) AS p FROM history').get();
      state.archivedRuns=sums.n;
      state.archivedPending=sums.p;
    }
    return state;
  } finally {db.close();}
}
