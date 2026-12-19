import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

// One durable local writer. The lock is deliberately not stolen automatically:
// a sleeping worker may still be alive and make paid requests.
export async function withStore(path, fn, runId) {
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
