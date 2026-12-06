const { test } = require('node:test');
const assert = require('node:assert/strict');
const { applyWindows, SessionCoordinator } = require('../src/session.cjs');
const { publicIdentity } = require('../src/accounts.cjs');
function setup({ focused=true, same=false, signedIn=true, activePid=22, inputReady=true, onScreen=true }={}) {
  const state = { installed:true, directories:{work:{home:'/nonexistent/work'},personal:{home:'/nonexistent/personal'}}, profiles:{work:{running:true,pid:11},personal:{running:true,pid:22}} };
  const service = { inspect:async()=>structuredClone(state), launch:async()=>({pid:22,running:true,focused}) };
  const native = { configure:async()=>({foregroundPid:activePid,foregroundWindow:'102',windows:[{pid:11,handle:'101',visible:true,minimized:false},{pid:22,handle:'102',visible:true,minimized:false,inputReady,onScreen}]}) };
  const coordinator=new SessionCoordinator(service,native,{binaryFinder:async()=>'/binary',accountReader:async(_,dirs)=>signedIn?publicIdentity({type:'chatgpt',email:same?'same@example.test':dirs.home+'@example.test'}):{signedIn:false}});
  return {coordinator,state};
}
test('running background processes are not reported as visible or active accounts',()=>{
  const {state}=setup(); const result=applyWindows(state,{foregroundPid:999,windows:[{pid:22,visible:false,minimized:false}]});
  assert.equal(result.profiles.personal.windowOpen,false);assert.equal(result.activeProfile,null);
});
test('switch requires the target account to actually become foreground',async()=>{
  await assert.rejects(setup({activePid:11}).coordinator.switch('personal'),e=>e.code==='focusFailed');
  await assert.rejects(setup({focused:false}).coordinator.switch('personal'),e=>e.code==='focusFailed');
});
test('a foreground window that cannot receive input is not reported as a successful switch',async()=>{
  await assert.rejects(setup({inputReady:false}).coordinator.switch('personal'),error=>error.code==='focusFailed');
});
test('an off-screen foreground window is not reported as accessible or a successful switch',async()=>{
  const {coordinator}=setup({onScreen:false});
  assert.equal((await coordinator.inspect()).profiles.personal.windowOpen,false);
  await assert.rejects(coordinator.switch('personal'),error=>error.code==='focusFailed');
});
test('successful switch verifies distinct saved identities through the account reader',async()=>{
  const result=await setup().coordinator.switch('personal');
  assert.equal(result.result.accountVerified,true);assert.equal(result.state.activeProfile,'personal');assert.equal(result.result.focused,true);
});
test('identical accounts are not reported as a successful account switch',async()=>{
  await assert.rejects(setup({same:true}).coordinator.switch('personal'),e=>e.code==='sameAccount');
});
test('a logged-out profile requests sign-in instead of claiming authenticated success',async()=>{
  const result=await setup({signedIn:false}).coordinator.switch('personal');
  assert.equal(result.result.accountVerified,false);assert.equal(result.result.requiresSignIn,true);
});
test('account metadata never includes access tokens or refresh tokens',()=>{
  const identity=publicIdentity({type:'chatgpt',email:'sample@example.test',access_token:'private',refresh_token:'private',id_token:'private'});
  assert.deepEqual(Object.keys(identity).sort(),['email','fingerprint','plan','signedIn','source','type'].sort());
  assert.equal(JSON.stringify(identity).includes('private'),false);
});
