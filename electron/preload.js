const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  versions: process.versions,
  showSaveDialog: () => ipcRenderer.invoke('show-save-dialog'),
  saveRecording: (path, data) => ipcRenderer.invoke('save-recording', path, data),
  getDesktopSources: () => ipcRenderer.invoke('get-desktop-sources'),
});
