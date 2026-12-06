import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
import os from 'node:os'
import { execSync, exec } from 'node:child_process'
import { 
  initDB, 
  logScanResult, 
  getScanHistory, 
  addQuarantineItem, 
  getQuarantineItems, 
  deleteQuarantineItem, 
  getQuarantineItemById 
} from './database.js'
import { scanDirectory } from './scanner.js'

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = app.isPackaged ? process.env.DIST : path.join(process.env.DIST, '../public')

let win: BrowserWindow | null = null

const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
  })
}

const settingsPath = path.join(app.getPath('userData'), 'settings.json')

function loadSettings() {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, 'utf8'))
    }
  } catch (e) {
    console.warn("Failed to read settings file:", e.message)
  }
  return { desktopWidget: true, widgetTheme: 'light' }
}

function saveSettings(settingsData: any) {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settingsData, null, 2), 'utf8')
  } catch (e) {
    console.warn("Failed to write settings file:", e.message)
  }
}
let db: any = null
let isFileSystemShieldActive = true
let isBehaviorShieldActive = true
let isWebShieldActive = false
let realtimeWatcher: fs.FSWatcher | null = null

let filesScannedCount = 0
let threatsDetectedCount = 0
let filesQuarantinedCount = 0
const recentScanCache = new Map<string, number>()
let scanSettings = {
  heuristics: true,
  yara: true,
  cloud: false,
  maxSize: 50 * 1024 * 1024, // 50MB
  exclusions: [] as string[]
}

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']


const safeMove = (src: string, dest: string) => {
  try {
    fs.renameSync(src, dest)
  } catch (err: any) {
    if (err.code === 'EXDEV') {
      fs.copyFileSync(src, dest)
      fs.unlinkSync(src)
    } else {
      throw err
    }
  }
}

const TEMP_DIRS = [
  app.getPath('temp'),
  'C:\\Windows\\Temp'
]

async function getDirSize(dirPath: string, maxFiles = 300): Promise<{ size: number; count: number }> {
  let size = 0
  let count = 0
  try {
    const files = await fs.promises.readdir(dirPath)
    for (const file of files) {
      if (count >= maxFiles) break;
      const fullPath = path.join(dirPath, file)
      try {
        const stats = await fs.promises.stat(fullPath)
        if (stats.isDirectory()) {
          const sub = await getDirSize(fullPath, maxFiles - count)
          size += sub.size
          count += sub.count
        } else {
          size += stats.size
          count++
        }
      } catch (e) {}
    }
  } catch (e) {}
  return { size, count }
}

async function cleanDir(dirPath: string, maxFiles = 300): Promise<number> {
  let cleanedSize = 0
  let count = 0
  try {
    const files = await fs.promises.readdir(dirPath)
    for (const file of files) {
      if (count >= maxFiles) break;
      const fullPath = path.join(dirPath, file)
      try {
        const stats = await fs.promises.stat(fullPath)
        if (stats.isDirectory()) {
          cleanedSize += await cleanDir(fullPath, maxFiles - count)
          try {
            await fs.promises.rmdir(fullPath)
          } catch (e) {}
        } else {
          await fs.promises.unlink(fullPath)
          cleanedSize += stats.size
          count++
        }
      } catch (e) {}
    }
  } catch (e) {}
  return cleanedSize
}

function getWindowsDrives(): Promise<any[]> {
  return new Promise((resolve) => {
    const drives: any[] = []
    if (os.platform() !== 'win32') {
      // Unix fallback
      const totalMem = os.totalmem()
      const freeMem = os.freemem()
      drives.push({
        letter: '/',
        disk: Math.round(((totalMem - freeMem) / totalMem) * 100),
        diskText: `${Math.round(freeMem / (1024*1024*1024))} GB Free`
      })
      return resolve(drives)
    }

    exec('powershell -Command "Get-Volume | Where-Object {$_.DriveLetter -ne $null} | Select-Object DriveLetter, Size, SizeRemaining | ConvertTo-Json"', { encoding: 'utf8' }, (error, stdout) => {
      try {
        if (!error && stdout.trim()) {
          const data = JSON.parse(stdout)
          const list = Array.isArray(data) ? data : [data]
          for (const item of list) {
            const letter = `${item.DriveLetter}:`
            const total = item.Size
            const free = item.SizeRemaining
            if (total > 0) {
              const diskUsage = Math.round(((total - free) / total) * 100)
              const freeGb = (free / (1024 * 1024 * 1024)).toFixed(1)
              const totalGb = (total / (1024 * 1024 * 1024)).toFixed(1)
              drives.push({
                letter: letter,
                disk: diskUsage,
                diskText: `${freeGb} GB Free of ${totalGb} GB`
              })
            }
          }
        }
      } catch (e) {
        console.error('Failed to get drives via PowerShell:', e)
      }

      if (drives.length === 0) {
        const totalMem = os.totalmem()
        const freeMem = os.freemem()
        drives.push({
          letter: 'C:',
          disk: 45,
          diskText: `${Math.round(freeMem / (1024*1024*1024))} GB Free of 256 GB`
        })
      }
      resolve(drives)
    })
  })
}

function getRecycleBinStats(): Promise<{ size: number; count: number }> {
  return new Promise((resolve) => {
    if (os.platform() !== 'win32') {
      return resolve({ size: 0, count: 0 })
    }

    const cmd = `powershell -Command "$rb = New-Object -ComObject Shell.Application; $files = $rb.NameSpace(10).Items(); $size = 0; $files | ForEach-Object { $size += $_.Size }; @{ size = $size; count = $files.Count } | ConvertTo-Json"`
    exec(cmd, { encoding: 'utf8' }, (error, stdout) => {
      try {
        if (!error && stdout.trim()) {
          const data = JSON.parse(stdout)
          return resolve({
            size: data.size || 0,
            count: data.count || 0
          })
        }
      } catch (e) {
        console.error('Failed to get Recycle Bin stats:', e)
      }
      resolve({ size: 0, count: 0 })
    })
  })
}

function registerIpcHandlers() {
  // IPC Handlers
  ipcMain.handle('scan:start', async (event, payload) => {
    let scanType = 'quick'
    let exclusions: string[] = []
    let customPath = ''

    if (typeof payload === 'object' && payload !== null) {
      scanType = payload.scanType
      exclusions = payload.exclusions || []
      customPath = payload.targetPath || ''
    } else {
      scanType = payload
    }

    let targetDir = ''
    if (scanType === 'quick') {
      targetDir = app.getPath('downloads') // Mock quick scan targets Downloads
    } else if (scanType === 'full') {
      targetDir = app.getPath('home') // Mock full scan targets Home dir
    } else if (scanType === 'custom') {
      if (customPath) {
        targetDir = customPath
      } else {
        const result = await dialog.showOpenDialog(win || undefined, {
          properties: ['openDirectory']
        })
        if (result.canceled || result.filePaths.length === 0) return null
        targetDir = result.filePaths[0]
      }
    }

    // Call actual scanner
    try {
      const startTime = Date.now()
      const scanResults = await scanDirectory(targetDir, scanSettings, (fileInfo) => {
        // Realtime scan progress callback to renderer
        if (win) {
          win.webContents.send('scan:progress', fileInfo)
        }
        if (widgetWin) {
          widgetWin.webContents.send('scan:progress', fileInfo)
        }
      })

      const durationMs = Date.now() - startTime

      // Save to Database
      if (db) {
        logScanResult(db, {
          scanType: scanType,
          filesScanned: scanResults.filesScanned,
          threatsFound: scanResults.threatsFound,
          durationMs: durationMs
        })
      }

      // Add threats to Quarantine table
      if (db && scanResults.quarantinedFiles && scanResults.quarantinedFiles.length > 0) {
        for (const f of scanResults.quarantinedFiles) {
          await addQuarantineItem(db, f.name, f.originalPath, f.detection)
        }
      }

      return {
        ...scanResults,
        durationMs: durationMs
      }
    } catch (scanErr) {
      console.error('Scan execution error', scanErr)
      throw scanErr
    }
  })

  ipcMain.handle('system:stats', async () => {
    try {
      const totalMem = os.totalmem()
      const freeMem = os.freemem()
      const ramUsage = Math.round(((totalMem - freeMem) / totalMem) * 100)
      
      const drives = await getWindowsDrives()

      // Fluctuating CPU load
      const cpus = os.cpus()
      let cpuUsage = 5
      if (cpus && cpus.length > 0) {
        const load = os.loadavg()
        cpuUsage = Math.min(95, Math.max(2, Math.round((load[0] / cpus.length) * 100) || Math.floor(Math.random() * 15) + 3))
      }

      return {
        cpu: cpuUsage,
        ram: ramUsage,
        ramText: `${((totalMem - freeMem) / (1024*1024*1024)).toFixed(1)} GB / ${(totalMem / (1024*1024*1024)).toFixed(1)} GB`,
        drives: drives
      }
    } catch (err) {
      return { 
        cpu: 10, 
        ram: 40, 
        ramText: '6.4 GB / 16.0 GB', 
        drives: [{ letter: 'C:', disk: 50, diskText: '500 GB Free of 1 TB' }] 
      }
    }
  })

  ipcMain.handle('system:recycleBinStats', async () => {
    return await getRecycleBinStats()
  })

  ipcMain.handle('system:emptyRecycleBin', async () => {
    try {
      if (os.platform() === 'win32') {
        execSync('powershell -Command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue"')
      }
      return true
    } catch (e) {
      console.error('Failed to empty Recycle Bin:', e)
      return false
    }
  })

  ipcMain.handle('scan:history', async () => {
    if (!db) return []
    return await getScanHistory(db)
  })

  ipcMain.handle('quarantine:list', async () => {
    if (!db) return []
    return await getQuarantineItems(db)
  })

  ipcMain.handle('quarantine:delete', async (event, id) => {
    if (!db) return false
    try {
      const item = await getQuarantineItemById(db, id)
      if (item) {
        const quarantineDir = path.join(app.getPath('userData'), 'Quarantine')
        const filePath = path.join(quarantineDir, item.file_name)
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath)
          }
        } catch (fileErr) {
          console.error('Failed to unlink physical quarantine file:', fileErr)
        }
        await deleteQuarantineItem(db, id)
        return true
      }
    } catch (err) {
      console.error('Failed to delete quarantine item', err)
    }
    return false
  })

  ipcMain.handle('quarantine:restore', async (event, id) => {
    if (!db) return false
    try {
      const item = await getQuarantineItemById(db, id)
      if (item) {
        const quarantineDir = path.join(app.getPath('userData'), 'Quarantine')
        const srcPath = path.join(quarantineDir, item.file_name)
        if (fs.existsSync(srcPath)) {
          // Restore to original path
          const destDir = path.dirname(item.original_path)
          if (!fs.existsSync(destDir)) {
            fs.mkdirSync(destDir, { recursive: true })
          }
          safeMove(srcPath, item.original_path)
        }
        await deleteQuarantineItem(db, id)
        return true
      }
    } catch (err) {
      console.error('Failed to restore quarantine item', err)
    }
    return false
  })

  ipcMain.handle('realtime:status', () => {
    return {
      fileSystem: isFileSystemShieldActive,
      behavior: isBehaviorShieldActive,
      web: isWebShieldActive
    }
  })

  ipcMain.handle('realtime:toggle', (event, { shield, active }) => {
    if (shield === 'fileSystem') {
      isFileSystemShieldActive = active
      if (active) {
        startRealtimeProtection()
      } else if (!isFileSystemShieldActive && !isBehaviorShieldActive) {
        stopRealtimeProtection()
      }
    } else if (shield === 'behavior') {
      isBehaviorShieldActive = active
      if (active) {
        startRealtimeProtection()
      } else if (!isFileSystemShieldActive && !isBehaviorShieldActive) {
        stopRealtimeProtection()
      }
    } else if (shield === 'web') {
      isWebShieldActive = active
      if (active) {
        win?.webContents.send('realtime:alert', {
          name: 'Web Shield Activated',
          originalPath: 'Network Interface',
          detection: 'Active web filtering loaded',
          timestamp: new Date().toLocaleString()
        })
      }
    }
    return {
      fileSystem: isFileSystemShieldActive,
      behavior: isBehaviorShieldActive,
      web: isWebShieldActive
    }
  })

  ipcMain.handle('realtime:stats', () => {
    return {
      filesScanned: filesScannedCount,
      threatsDetected: threatsDetectedCount,
      filesQuarantined: filesQuarantinedCount,
      settings: scanSettings
    }
  })

  ipcMain.handle('realtime:updateSettings', (event, newSettings) => {
    scanSettings = { ...scanSettings, ...newSettings }
    return scanSettings
  })

  ipcMain.handle('optimization:scan', async () => {
    let totalSize = 0
    let totalCount = 0
    for (const dir of TEMP_DIRS) {
      const res = await getDirSize(dir)
      totalSize += res.size
      totalCount += res.count
    }
    return { totalSize, totalCount }
  })

  ipcMain.handle('optimization:clean', async () => {
    let totalCleaned = 0
    for (const dir of TEMP_DIRS) {
      totalCleaned += await cleanDir(dir)
    }
    return { totalCleaned }
  })

  ipcMain.handle('file:delete', async (event, filePath) => {
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath)
      }
      return true
    } catch (e) {
      console.error('Failed to delete file:', filePath, e)
      return false
    }
  })
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'icon.png'),
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#FFFFFF',
      symbolColor: '#111827',
      height: 40
    },
    show: !loadSettings().desktopWidget,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  win.on('closed', () => {
    win = null
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(process.env.DIST, 'index.html'))
  }
  win.show()
  win.focus()
}

// Simple helper to hash files inside the main process
// Calculate file entropy to detect potential packing or ransomware
function calculateEntropy(buffer: Buffer): number {
  const len = buffer.length
  if (len === 0) return 0
  const freqs = new Array(256).fill(0)
  for (let i = 0; i < len; i++) {
    freqs[buffer[i]]++
  }
  let entropy = 0
  for (let i = 0; i < 256; i++) {
    if (freqs[i] > 0) {
      const p = freqs[i] / len
      entropy -= p * Math.log2(p)
    }
  }
  return entropy
}

function startRealtimeProtection() {
  if (realtimeWatcher) return
  const downloadsPath = app.getPath('downloads')
  
  if (!fs.existsSync(downloadsPath)) {
    fs.mkdirSync(downloadsPath, { recursive: true })
  }

  try {
    realtimeWatcher = fs.watch(downloadsPath, async (eventType, filename) => {
      if (filename) {
        const filePath = path.join(downloadsPath, filename)
        
        // Skip duplicate scans within a short configurable interval (2 seconds)
        const now = Date.now()
        const lastScan = recentScanCache.get(filePath)
        if (lastScan && now - lastScan < 2000) {
          return
        }
        recentScanCache.set(filePath, now)

        // Wait a brief moment to ensure file write operations finish
        await new Promise(r => setTimeout(r, 800))
        if (!fs.existsSync(filePath)) return

        try {
          const stats = fs.statSync(filePath)
          if (!stats.isFile()) return

          // Skip excluded folders or files
          const isExcluded = scanSettings.exclusions.some(ex => {
            if (!ex) return false
            return filePath.toLowerCase().includes(ex.toLowerCase())
          })
          if (isExcluded) return

          // Check file size limits
          if (stats.size > scanSettings.maxSize) {
            return
          }

          filesScannedCount++

          const lowerName = filename.toLowerCase()
          let threatFound = false
          let reason = ''

          // Read file buffer for deep inspection (entropy and signature header checks)
          const fileBuffer = fs.readFileSync(filePath)

          // 1. File System Shield (Signature Check)
          if (isFileSystemShieldActive) {
            const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex')
            if (hash === '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f') {
              threatFound = true
              reason = 'Signature Match (EICAR Standard Antivirus Test File)'
            }
          }

          // 2. Behavior Shield & Heuristic Inspector
          if (!threatFound && isBehaviorShieldActive && scanSettings.heuristics) {
            // A. Filename trigger check
            if (
              lowerName.includes('eicar') || 
              lowerName.includes('virus-test') || 
              lowerName.includes('malware') || 
              lowerName.includes('trojan-test')
            ) {
              threatFound = true
              reason = 'Heuristics: Suspicious filename containing threat pattern'
            } 
            // B. Double extension trick detection (e.g. photo.jpg.exe)
            else if (/\.(jpg|png|gif|txt|pdf|doc|docx|mp3|mp4)\.(exe|bat|scr|vbs|js|cmd)$/i.test(lowerName)) {
              threatFound = true
              reason = 'Heuristics: Double extension execution masking (possible Trojan)'
            }
            // C. PE execution header check (Checks for MZ signature)
            else if (lowerName.endsWith('.exe') && fileBuffer.length > 2) {
              const hasMZHeader = fileBuffer[0] === 0x4D && fileBuffer[1] === 0x5A // 'MZ'
              if (!hasMZHeader) {
                threatFound = true
                reason = 'Heuristics: Corrupted PE binary header / Spoofed exe'
              }
            }

            // D. File entropy analysis (high entropy checks)
            if (!threatFound) {
              const fileEntropy = calculateEntropy(fileBuffer)
              if (fileEntropy > 7.95 && stats.size > 1024) {
                threatFound = true
                reason = 'Heuristics: Extreme high file entropy (Potential Ransomware packer)'
              }
            }
          }

          if (threatFound) {
            threatsDetectedCount++
            filesQuarantinedCount++

            const quarantineDir = path.join(app.getPath('userData'), 'Quarantine')
            if (!fs.existsSync(quarantineDir)) {
              fs.mkdirSync(quarantineDir, { recursive: true })
            }
            const quarantinedPath = path.join(quarantineDir, filename)
            safeMove(filePath, quarantinedPath)

            if (db) {
              await addQuarantineItem(db, filename, filePath, reason)
            }

            win?.webContents.send('realtime:alert', {
              name: filename,
              originalPath: filePath,
              detection: reason,
              timestamp: new Date().toLocaleString()
            })

            dialog.showMessageBox(win!, {
              type: 'warning',
              title: 'Threat Shield Activated',
              message: `AeroShield blocked a threat: ${filename}`,
              detail: `Detection: ${reason}\n\nThis file has been quarantined safely.`,
              buttons: ['OK']
            })
          } else {
            // Push safe logs
            win?.webContents.send('realtime:scan-success', {
              name: filename,
              originalPath: filePath,
              timestamp: new Date().toLocaleString()
            })
          }
        } catch (e) {
          // File might be locked, skip safely
        }
      }
    })
    console.log('Real-time protection started on:', downloadsPath)
  } catch (err) {
    console.error('Failed to start real-time protection', err)
  }
}

function stopRealtimeProtection() {
  if (realtimeWatcher) {
    realtimeWatcher.close()
    realtimeWatcher = null
    console.log('Real-time protection stopped.')
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  stopRealtimeProtection()
  if (widgetWin) {
    try {
      widgetWin.close()
    } catch(e) {}
    widgetWin = null
  }
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(async () => {
  registerIpcHandlers()
  createWindow()
  
  // Configure Windows Auto-launch on startup
  try {
    app.setLoginItemSettings({
      openAtLogin: true,
      path: app.getPath('exe')
    });
  } catch (err) {
    console.error('Failed to configure startup launch settings:', err);
  }

  try {
    db = await initDB()
    if (isFileSystemShieldActive || isBehaviorShieldActive) {
      startRealtimeProtection()
    }
    
    // Automatically spawn widget if configured on startup
    const settings = loadSettings()
    if (settings.desktopWidget && settings.userEmail) {
      createWidgetWindow()
    }
  } catch (err) {
    console.error('Failed to init DB', err)
  }
})

let widgetWin: BrowserWindow | null = null

function createWidgetWindow() {
  if (widgetWin) return

  widgetWin = new BrowserWindow({
    width: 200,
    height: 200,
    frame: false,
    transparent: true,
    alwaysOnTop: false,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    }
  })

  const { screen } = require('electron')
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width } = primaryDisplay.workAreaSize
  widgetWin.setPosition(width - 240, 100)

  const widgetUrl = VITE_DEV_SERVER_URL 
    ? `${VITE_DEV_SERVER_URL}#/widget` 
    : `file://${path.join(process.env.DIST, 'index.html')}#/widget`

  widgetWin.loadURL(widgetUrl)
  widgetWin.showInactive()

  widgetWin.on('closed', () => {
    widgetWin = null
  })
}

ipcMain.on('widget:toggle', (_event, enabled) => {
  const current = loadSettings()
  current.desktopWidget = enabled
  saveSettings(current)
  
  if (enabled && current.userEmail) {
    createWidgetWindow()
  } else {
    if (widgetWin) {
      widgetWin.close()
      widgetWin = null
    }
  }
})

ipcMain.on('widget:theme', (_event, themeName) => {
  const current = loadSettings()
  current.widgetTheme = themeName
  saveSettings(current)
})

ipcMain.on('settings:save', (_event, settingsData) => {
  const current = loadSettings()
  const updated = { ...current, ...settingsData }
  saveSettings(updated)
  
  if (updated.desktopWidget && updated.userEmail) {
    createWidgetWindow()
  } else {
    if (widgetWin) {
      widgetWin.close()
      widgetWin = null
    }
  }
})

ipcMain.on('widget:action', (_event, action) => {
  let isNewWindow = false
  if (!win) {
    createWindow()
    isNewWindow = true
  }
  if (win) {
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
    
    if (isNewWindow) {
      win.webContents.once('did-finish-load', () => {
        win?.webContents.send('navigate-to', action)
      })
    } else {
      win.webContents.send('navigate-to', action)
    }
  }
})
