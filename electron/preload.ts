import { ipcRenderer, contextBridge } from 'electron'

contextBridge.exposeInMainWorld('electron', {
  ipcRenderer: {
    on(channel: string, listener: (event: any, ...args: any[]) => void) {
      return ipcRenderer.on(channel, listener)
    },
    off(channel: string, listener: (event: any, ...args: any[]) => void) {
      return ipcRenderer.off(channel, listener)
    },
    send(channel: string, ...args: any[]) {
      return ipcRenderer.send(channel, ...args)
    },
    invoke(channel: string, ...args: any[]) {
      return ipcRenderer.invoke(channel, ...args)
    }
  },
  scan: {
    start: (type: string) => ipcRenderer.invoke('scan:start', type),
    getHistory: () => ipcRenderer.invoke('scan:history'),
    onProgress: (callback: (data: any) => void) => {
      const listener = (_event: any, data: any) => callback(data)
      ipcRenderer.on('scan:progress', listener)
      return () => ipcRenderer.removeListener('scan:progress', listener)
    }
  },
  quarantine: {
    list: () => ipcRenderer.invoke('quarantine:list'),
    delete: (id: number) => ipcRenderer.invoke('quarantine:delete', id),
    restore: (id: number) => ipcRenderer.invoke('quarantine:restore', id)
  },
  realtime: {
    getStatus: () => ipcRenderer.invoke('realtime:status'),
    toggle: (active: boolean) => ipcRenderer.invoke('realtime:toggle', active),
    stats: () => ipcRenderer.invoke('realtime:stats'),
    updateSettings: (settings: any) => ipcRenderer.invoke('realtime:updateSettings', settings),
    onAlert: (callback: (data: any) => void) => {
      const listener = (_event: any, data: any) => callback(data)
      ipcRenderer.on('realtime:alert', listener)
      return () => ipcRenderer.removeListener('realtime:alert', listener)
    },
    onScanSuccess: (callback: (data: any) => void) => {
      const listener = (_event: any, data: any) => callback(data)
      ipcRenderer.on('realtime:scan-success', listener)
      return () => ipcRenderer.removeListener('realtime:scan-success', listener)
    }
  },
  system: {
    getStats: () => ipcRenderer.invoke('system:stats'),
    scanOptimization: () => ipcRenderer.invoke('optimization:scan'),
    cleanOptimization: () => ipcRenderer.invoke('optimization:clean'),
    deleteFile: (filePath: string) => ipcRenderer.invoke('file:delete', filePath),
    getRecycleBinStats: () => ipcRenderer.invoke('system:recycleBinStats'),
    emptyRecycleBin: () => ipcRenderer.invoke('system:emptyRecycleBin')
  }
})
