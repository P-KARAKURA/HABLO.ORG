// The small, safe bridge between the HABLO page and the desktop app.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('habloDesktop', {
  openExternal: (url) => ipcRenderer.invoke('hablo:open-external', url),
  onAuthCallback: (callback) => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on('hablo:auth-callback', listener)
    return () => ipcRenderer.removeListener('hablo:auth-callback', listener)
  },
})
