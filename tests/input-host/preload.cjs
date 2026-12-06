const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('probe',{switch:id=>ipcRenderer.invoke('probe:switch',id)});
