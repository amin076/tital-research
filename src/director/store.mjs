import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

// One durable local writer. The lock is deliberately not stolen automatically:
// a sleeping worker may still be alive and make paid requests.
export async function withStore(path, operate, runId) {
  // All three backends must persist the same queue even when a caller used
  // the low-level memory API between ticks. Read-only handles stay read-only.
  const fn=(state,persist,readRun)=>{
    const saved=new WeakSet();
    // The lab may be changed by a review outside scienceCycle. A previous
    // receipt cannot attest to that new memory, even if the lab is paused.
    // Memory and provenance transactions replace their respective records.
    // A detached writer may supply a new state object for the same workspace.
    const ledger=c=>[c.scientificMemory,c.provenance];
    const ledgers=new Map(state?.scienceLab?state.companies.map(c=>[c.id,ledger(c)]):[]);
    return operate(state,async next=>{
      const labWrite=next?.scienceLab&&next.domain==='GENERAL';
      if(labWrite&&!next.scienceLab.pending&&ledgers.size&&
          (ledgers.size!==next.companies.length||next.companies.some(c=>!isDeepStrictEqual(ledgers.get(c.id),ledger(c)))))
        next.scienceLab.pending=true;
      const changed=next?.domain==='GENERAL'?next.companies.filter(c=>
        c.autonomy?.enabled&&c.scientificMemory&&!saved.has(c.scientificMemory)):[];
      if(changed.length){
        // Memory transactions replace the ledger. Skip unchanged ledgers
        // during the many checkpoints of a single research cycle.
        const {checkpointCorrections}=await import('./supervisor.mjs');
        for(const c of changed)checkpointCorrections(next,c);
      }
      await persist(next);
      if(labWrite){
        ledgers.clear();
        for(const c of next.companies)ledgers.set(c.id,ledger(c));
      }
      for(const c of changed)saved.add(c.scientificMemory);
    },readRun);
  };
  if(path.startsWith('firestore:')){
    const {withResearchStore}=await import('./research-store.mjs');
    return withResearchStore(path.slice(10),fn,runId);
  }
  if(process.env.TITAL_PRODUCTION==='1')throw Error('Production requires firestore:NAME');
  if(path.endsWith('.sqlite')) {
    const {withDatabase}=await import('./sqlite.mjs');
    return withDatabase(path,fn,runId);
  }
  path = resolve(path);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const lock = `${path}.lock`;
  let handle;
  try { handle = await open(lock, 'wx', 0o600); }
  catch (error) {
    if (error.code === 'EEXIST') throw new Error(`Research store locked: ${lock}. Verify the original worker has stopped before removing a stale lock.`);
    throw error;
  }
  try {
    await handle.writeFile(JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
    let state = null;
    try { state = JSON.parse(await readFile(path, 'utf8')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    const save = async (next) => {
      const tmp = `${path}.${randomUUID()}.tmp`;
      const out = await open(tmp, 'wx', 0o600);
      try { await out.writeFile(JSON.stringify(next, null, 2)); await out.sync(); }
      finally { await out.close(); }
      try { await rename(tmp, path); }
      catch (error) { await unlink(tmp).catch(() => {}); throw error; }
      // Linux directory fsync makes the rename durable; not all platforms support it.
      if (process.platform === 'linux') {
        const dir = await open(dirname(path), 'r');
        try { await dir.sync(); } finally { await dir.close(); }
      }
    };
    return await fn(state, save);
  } finally {
    await handle.close();
    await unlink(lock);
  }
}
