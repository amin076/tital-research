import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Firestore} from '@google-cloud/firestore';
import {sessionAuth} from '../scripts/cloud-memory-session.mjs';
import {withResearchStore,withVerificationWriter} from '../src/director/research-store.mjs';

const space='science-lab-verify-'+randomUUID();
const inputs={space,writer:'fixture-operator-writer',reader:'fixture-operator-reader'};
const env={GOOGLE_CLOUD_PROJECT:'tital-research-234612f6c9',DATABASE:'research-memory'};

test('reject invalid session inputs, unrelated workspaces and shared identities',()=>{
  for(const patch of [{writer:''},{reader:inputs.writer},{space:'general'},{writer:'two words here'},
    {space:'science-lab-'+randomUUID()},{reader:null}]){
    assert.throws(()=>sessionAuth({...inputs,...patch}),/Invalid session/);
  }
});

test('isolated session has no operator credential and keeps reader separate',async()=>{
  const {authClient,write,read}=sessionAuth(inputs);
  assert.equal(await read.getAccessToken(),inputs.reader);
  assert.equal(await write.getAccessToken(),inputs.writer);
  assert.equal((await authClient.getRequestHeaders()).get('authorization'),'Bearer '+inputs.writer);
  assert.doesNotMatch(JSON.stringify(authClient),/fixture-/);
  await withVerificationWriter(space,authClient,async()=>{
    assert.throws(()=>withVerificationWriter(space,authClient,()=>{}),/context/);
    await assert.rejects(withResearchStore('general',()=>{},null,env),/scope/);
    for(const patch of [{DATABASE:'other'},{TITAL_PRODUCTION:'1'},{GOOGLE_CLOUD_PROJECT:'wrong'}]){
      await assert.rejects(withResearchStore(space,()=>{},null,{...env,...patch}),/scope/);
    }
  });
});

test('locked Firestore SDK takes the scoped writer rather than ambient credentials',async t=>{
  const {authClient}=sessionAuth(inputs);
  const original=process.env.FIRESTORE_EMULATOR_HOST;
  t.after(()=>{if(original!==undefined)process.env.FIRESTORE_EMULATOR_HOST=original;});
  delete process.env.FIRESTORE_EMULATOR_HOST;
  // Intercept before any transaction or external connection. Check the SDK
  // actually chose the supplied client, not just that the option was passed.
  const stop=Error('offline');
  t.mock.method(Firestore.prototype,'runTransaction',async function(){
    const client=this._clientPool.clientFactory(true);
    try{assert.equal(await client.auth.getClient(),authClient);}
    finally{await client.close();}
    throw stop;
  });
  await assert.rejects(withVerificationWriter(space,authClient,()=>
    withResearchStore(space,()=>{},null,env)),e=>e===stop);
});
