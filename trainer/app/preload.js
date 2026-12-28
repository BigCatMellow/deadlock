const { contextBridge, ipcRenderer: ipc } = require('electron');
contextBridge.exposeInMainWorld('app', {
  data: () => ipc.invoke('data'), play: pick => ipc.invoke('play', pick), stop: () => ipc.invoke('stop'), leave: () => ipc.invoke('leave'),
  link: name => ipc.invoke('link', name), again: () => ipc.invoke('again'),
  window: what => ipc.invoke('window', what), shop: (right, of) => ipc.invoke('shop', right, of), drawn: () => ipc.invoke('drawn'),
  on: (what, then) => { if (['step', 'done', 'big', 'leaving', 'site', 'reading'].includes(what)) ipc.on(what, (_, data) => then(data)); }
});
