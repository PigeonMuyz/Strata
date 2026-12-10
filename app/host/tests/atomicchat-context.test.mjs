import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {atomicChatLegacyDefault, withAtomicChatContext, atomicChatSavedContext} from '../server/atomicchat-context.mjs';
import {nativeFixture, finishJob} from './helpers/native-fixture.mjs';

const legacy = () => ({
  arch:'qwen4exp', custom:true, drafting:'off',
  own_gguf_files:{shard1:'C:\\Models\\Qwen4-35B-A3B-Uncensored-AD-Q4_K_M.gguf'},
  args:['--kv','int8','--max-context','4096'],
});

test('only an unused legacy 4K default migrates; a manual selection is kept', () => {
  const old=legacy();
  assert.equal(atomicChatLegacyDefault(old),true);
  assert.equal(atomicChatSavedContext(withAtomicChatContext(old)),131072);
  const explicit={...old,ui_context_chosen:true};
  assert.equal(withAtomicChatContext(explicit),explicit);
  const other={...old,own_gguf_files:{shard1:'C:\\Models\\other.gguf'}};
  assert.equal(withAtomicChatContext(other,262144),other);
  assert.throws(()=>withAtomicChatContext(old,262145),/256K/);
  const picked=withAtomicChatContext(old,262144,true);
  assert.equal(atomicChatSavedContext(picked),262144);
  assert.equal(picked.ui_context_chosen,true);
  assert.ok(picked.args.includes('--kv-resident'));
  assert.equal(atomicChatSavedContext(withAtomicChatContext(picked,16384,true)),16384);
});

test('Models load sends the migrated or selected context to the engine and saves it without setup', async () => {
  const f=nativeFixture();
  try {
    const model='iq2_xs', file=join(f.repo,'strata-iq2_xs.json');
    f.installed.models[0].context=4096;
    writeFileSync(file,JSON.stringify(legacy()));
    await f.control.refresh(true);
    for (const [choice,requested,served] of [[undefined,131072,131072],[262144,262144,131072],[16384,16384,16384]]) {
      f.setAnnouncedContext(served);
      const args={model,...(choice?{context:choice,contextChosen:true}:{})};
      const done=await finishJob(f.control,f.control.operation('load',args).id);
      assert.equal(done.state,'done',done.error);
      const instance=f.control.resolveInstance(done.result.instanceId);
      assert.equal(atomicChatSavedContext(JSON.parse(readFileSync(instance.configPath,'utf8'))),requested);
      assert.equal(atomicChatSavedContext(JSON.parse(readFileSync(file,'utf8'))),requested);
      assert.equal(instance.context,served);
      if(choice) assert.equal(JSON.parse(readFileSync(file,'utf8')).ui_context_chosen,true);
    }
    assert.equal(f.rpcCalls.some(c=>c.name==='strata_install'),false);
  } finally {await f.cleanup();}
});
