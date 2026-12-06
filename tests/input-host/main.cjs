const { app, BrowserWindow, ipcMain }=require('electron');
const path=require('node:path');
const { NativeWindows }=require('../../src/native-windows.cjs');
const role=process.env.CAM_INPUT_ROLE;
if(!['work','personal'].includes(role))throw Error('Invalid input-probe role.');
app.setPath('userData',process.env.CAM_INPUT_DATA);
let native,dock,mainWindow;
const primary=app.requestSingleInstanceLock();
if(!primary) app.quit();
app.on('second-instance',()=>{if(mainWindow){mainWindow.show();mainWindow.focus();}});
if(primary) app.whenReady().then(async()=>{
  const window=new BrowserWindow({width:760,height:500,x:role==='work'?150:240,y:role==='work'?150:200,title:'Account Input Probe - '+(role==='work'?'Work':'Personal'),autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  mainWindow=window;
  await window.loadFile(path.join(__dirname,'host.html'),{query:{role}});
  if(role==='work'){
    native=new NativeWindows(path.join(__dirname,'../..'));
    const pids={work:process.pid,personal:Number(process.env.CAM_PERSONAL_PID)};
    await native.configure({profiles:{work:{running:true,pid:pids.work},personal:{running:true,pid:pids.personal}}});
    ipcMain.handle('probe:switch',async(_,id)=>{
      if(!Object.hasOwn(pids,id))throw Error('Invalid role');
      require('node:child_process').spawn(process.execPath,[__filename],{env:{...process.env,CAM_INPUT_ROLE:id,CAM_INPUT_DATA:path.join(path.dirname(process.env.CAM_INPUT_DATA),id)},windowsHide:true,stdio:'ignore'});
      for(let i=0;i<20;i++){try{return await native.focus(pids[id]);}catch(error){if(i===19)throw error;await new Promise(resolve=>setTimeout(resolve,100));}}
    });
    dock=new BrowserWindow({width:300,height:34,frame:false,show:false,skipTaskbar:true,resizable:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
    await dock.loadFile(path.join(__dirname,'dock.html'));
    dock.showInactive();
    await native.attach(dock.getNativeWindowHandle().readBigUInt64LE().toString());
  }
}).catch(error=>{console.error(error);app.exit(1);});
app.on('before-quit',()=>native?.close());
app.on('window-all-closed',()=>app.quit());
