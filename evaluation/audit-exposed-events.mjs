// Validate input contracts separately from scoring or application behavior.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root=process.argv[2];
for(const [folder,result] of [['sealed','fresh-behavior-01'],['sealed-round3','fresh-behavior-02']]){
  const bytes=readFileSync(join(root,'evaluation',folder,'engine-behavior-holdout.json'));
  const receipt=JSON.parse(readFileSync(join(root,'evaluation',result,'receipt.json')));
  const digest=createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest,receipt.datasetSHA256);
  const data=JSON.parse(bytes);
  assert.equal(data.schemaVersion,1);
  assert.equal(data.scenarios.length,18);
  const ids=new Set();
  let claims=0,events=0;
  for(const s of data.scenarios){
    assert.ok(s.id&&!ids.has(s.id));
    ids.add(s.id);
    assert.ok(s.expected.requiredStatePredicates.length);
    assert.ok(Array.isArray(s.expected.forbiddenStatePredicates));
    const aliases=new Map(),nodes=new Set(),seen=new Set();
    for(const e of s.events){
      events++;
      assert.ok(e.id&&!seen.has(e.id));
      seen.add(e.id);
      const p=e.payload??{};
      if(p.version!==undefined)assert.ok(Number.isSafeInteger(p.version)&&p.version>0);
      switch(e.type){
        case 'OBSERVE_SOURCE':
          assert.ok(p.sourceId&&p.url&&p.content);
          if(aliases.has(p.sourceId))assert.equal(aliases.get(p.sourceId),p.url);
          aliases.set(p.sourceId,p.url);
          break;
        case 'RECORD_CLAIM':case 'RECORD_LESSON':
          if(e.type==='RECORD_CLAIM'){assert.equal(p.verdict,'SUPPORTED');claims++;}
          assert.ok(p.nodeId&&p.text);
          for(const ref of p.sources??[])assert.ok(aliases.has(ref));
          for(const ref of p.dependsOn??[])assert.ok(nodes.has(ref));
          nodes.add(p.nodeId);
          break;
        case 'SOURCE_NOTICE':assert.ok(aliases.has(p.sourceId));break;
        case 'REVIEW_NODE':assert.ok(nodes.has(p.nodeId));break;
        case 'REVIEW_LINEAGE':for(const ref of p.sourceIds)assert.ok(aliases.has(ref));break;
        case 'PLAN_NEXT':case 'RESTART':break;
        default:assert.fail('Unrecognized event '+e.type);
      }
    }
  }
  console.log({folder,digest,scenarios:ids.size,events,claims});
}
