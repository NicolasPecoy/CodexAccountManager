const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('accounts', {
  inspect: () => ipcRenderer.invoke('profiles:inspect'), launch: id => ipcRenderer.invoke('profiles:launch', id), folder: id => ipcRenderer.invoke('profiles:folder', id),
  companion: enabled => ipcRenderer.invoke('window:companion', enabled), settings: value => ipcRenderer.invoke('settings:update', value), getSettings: () => ipcRenderer.invoke('settings:get'),
  showManager: () => ipcRenderer.invoke('window:show-manager'),
  getUpdates: () => ipcRenderer.invoke('updates:get'), checkUpdates: () => ipcRenderer.invoke('updates:check'),
  onUpdates: callback => { ipcRenderer.on('updates:changed', (_, data) => callback(data)); },
  onSettings: callback => { ipcRenderer.on('settings:changed', (_, data) => callback(data)); },
  onChange: callback => { ipcRenderer.on('profiles:changed', (_, data) => callback(data)); }
});
