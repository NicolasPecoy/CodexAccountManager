const {_electron:electron}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const root=path.resolve(__dirname,'..');
let work,personal,directory;
(async()=>{
  directory=await fs.mkdtemp(path.join(os.tmpdir(),'cam-native-input-'));
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  personal=await electron.launch({args:[path.join(__dirname,'input-host/main.cjs')],env:{...env,CAM_INPUT_ROLE:'personal',CAM_INPUT_DATA:path.join(directory,'personal')}});
  const personalPid=await personal.evaluate(({app})=>app.getAppMetrics().find(metric=>metric.type==='Browser').pid);
  work=await electron.launch({args:[path.join(__dirname,'input-host/main.cjs')],env:{...env,CAM_INPUT_ROLE:'work',CAM_PERSONAL_PID:String(personalPid),CAM_INPUT_DATA:path.join(directory,'work')}});
  for(const [role,application] of [['work',work],['personal',personal]])application.process().stderr.on('data',data=>console.error(role+': '+data.toString()));
  const w=await work.firstWindow(),p=await personal.firstWindow();
  const wait=(page,text,clicks)=>page.waitForFunction(({text,clicks})=>document.querySelector('#input').value.endsWith(text)&&Number(document.querySelector('#clicks').textContent)>=clicks,{text,clicks},{timeout:1800000});
  console.log('Ready for native mouse and keyboard test: Work -> Personal -> Work.');
  await wait(w,'work input 123',1);console.log('PASS: Work received OS keyboard input and mouse click.');
  await wait(p,'personal input 456',1);console.log('PASS: Personal received OS keyboard input and mouse click after switching.');
  await wait(w,'work input 123 back',2);console.log('PASS: Work received OS keyboard input and mouse click after switching back.');
  await w.screenshot({path:path.join(root,'artifacts/native-input-work.png')});
  await p.screenshot({path:path.join(root,'artifacts/native-input-personal.png')});
  await fs.writeFile(path.join(root,'artifacts/native-input.json'),JSON.stringify({date:new Date().toISOString(),result:'PASS',host:'Two separate local Chromium processes',input:'Computer Use OS keyboard/mouse injection',roundTrip:'Work -> Personal -> Work',keyboard:true,mouse:true,networkRequests:false},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  if(work)await work.close();if(personal)await personal.close();
  if(directory&&path.resolve(directory).startsWith(path.resolve(os.tmpdir())+path.sep)&&path.basename(directory).startsWith('cam-native-input-'))await fs.rm(directory,{recursive:true,force:true});
});
