// This storage adapter is only bundled into the isolated preview. A whole
// checkpoint, including its pending corrections, commits in one transaction.
// Browser locks serialize writers across tabs. The version comparison also
// protects browsers without Web Locks against a stale read or concurrent reset.
import {checkpointCorrections} from './src/director/supervisor.mjs';

const databaseName = 'tital-synthetic-stage-v1';
const collection = 'director';
let opening;

function openDatabase() {
  if (!opening) opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(collection);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = undefined; };
      resolve(db);
    };
  }).catch(error => { opening = undefined; throw error; });
  return opening;
}

async function checkpoint(next, expected) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(collection, next === undefined ? 'readonly' : 'readwrite');
    const records = tx.objectStore(collection);
    const read = records.get('workspace');
    let row, error;
    tx.oncomplete = () => resolve(row);
    tx.onabort = () => reject(error ?? tx.error ?? Error('Storage unavailable'));
    read.onsuccess = () => {
      row = read.result ?? {version: 0, state: null};
      if (next === undefined) return;
      if (expected !== row.version) {
        error = Object.assign(Error('Workspace changed in another tab'), {code: 'BUSY'});
        tx.abort();
        return;
      }
      row = {version: row.version + 1, state: next};
      records.put(row, 'workspace');
    };
  });
}

export function withStore(path, operate) {
  if (path !== 'browser:stage') throw Error('Invalid staging workspace');
  async function locked() {
    let {state, version} = await checkpoint();
    const saved = new WeakSet();
    return operate(state, async next => {
      const changed = next?.companies.filter(c =>
        c.autonomy?.enabled && c.scientificMemory && !saved.has(c.scientificMemory)) ?? [];
      for (const c of changed) checkpointCorrections(next, c);
      version = (await checkpoint(next, version)).version;
      for (const c of changed) saved.add(c.scientificMemory);
      state = next;
    }, async id => state?.runs.find(r => r.id === id));
  }
  return globalThis.navigator?.locks
    ? navigator.locks.request(databaseName, locked) : locked();
}
