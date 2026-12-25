// Replay passes only versus the full saved synthetic roster. No change to selection.
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {followUp} from '../evaluation/follow-up.mjs';
import {auditExposed} from '../evaluation/retention-trace.mjs';
import {localQuotes} from '../src/director/modes.mjs';

const crossed=JSON.parse(readFileSync(new URL('../docs/crossed-replay.json',import.meta.url)));
const windowId='same-archive-v13', version='all-required-spans/v1';
const norm=t=>t.replace(/\s+/gu,' ').trim();
const rows=[];
const {inputs,implementation,replay}=auditExposed(resolve(process.argv[2]),localQuotes,'bounded',row=>{
  const score=phase=>row.targets.every(t=>row.documents.some(d=>d.id===t.sourceId &&
    d[phase].some(q=>norm(q).includes(norm(t.text)))));
  rows.push({id:row.split+'/'+row.id,before:score('before'),after:score('after'),windowId});
});
assert.equal(replay.baselineDifferences,0);
assert.deepEqual(inputs,crossed.inputs);
assert.equal(implementation,crossed.implementation);
assert.equal(version,crossed.scores.versions[1]);
const eligible=rows.map(r=>r.id);
const opts={beforeVersion:version,afterVersion:version,windowId,eligible};
const full=followUp({...opts,rows});
assert.equal(full.bounds.later.low,crossed.scores.cells[3].passed);
assert.equal(full.cells.gained,crossed.scores.changes.newJudge.gained);
assert.equal(full.cells.lost,crossed.scores.changes.newJudge.lost);
const selected=followUp({...opts,rows:rows.map(r=>r.before?r:{...r,after:null})});
console.log(JSON.stringify({scope:'Synthetic exposed same-horizon comparison. Mask later results of the original failures. Bounds are logical, not confidence intervals. No elapsed-time experiment.',
  full,selected},null,2));
