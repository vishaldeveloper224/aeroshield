import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

// Mock malware signatures (EICAR standard antivirus test file hash, and common test file hashes)
const MALWARE_SIGNATURES = new Set([
  '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f', // EICAR Standard
  '44d88612fea8a8f36de82e1278abb02f', // MD5 EICAR
])

// Directories to skip to prevent scanning freezes/infinite loops
const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.git',
  'appdata',
  'cookies',
  'cache',
  'local settings',
  'system32',
  'winsxs',
  'microsoft'
])

const hashFile = (filePath: string): Promise<string> => {
  return new Promise((resolve) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)
    
    stream.on('data', (data) => hash.update(data))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', () => resolve('')) // Resolve empty if file locked
  })
}

const heuristicCheck = (filePath: string, fileName: string, stats: fs.Stats): { detected: boolean; reason: string } => {
  const ext = path.extname(filePath).toLowerCase()
  const lowerName = fileName.toLowerCase()
  const lowerPath = filePath.toLowerCase()

  // 1. Filename keyword checks
  if (
    lowerName.includes('eicar') || 
    lowerName.includes('virus-test') || 
    lowerName.includes('malware') || 
    lowerName.includes('trojan-test')
  ) {
    return { detected: true, reason: 'Suspicious filename containing security test pattern' }
  }

  // 2. Double extension trick detection (e.g. photo.jpg.exe)
  if (/\.(jpg|png|gif|txt|pdf|doc|docx|mp3|mp4)\.(exe|bat|scr|vbs|js|cmd)$/i.test(lowerName)) {
    return { detected: true, reason: 'Double extension execution masking (possible Trojan)' }
  }

  // 3. Suspiciously small executables
  if ((ext === '.exe' || ext === '.scr' || ext === '.vbs') && stats.size < 2048 && stats.size > 0) {
    return { detected: true, reason: 'Suspiciously small system execution shell' }
  }

  // 4. Scripts in startup directory (High Security)
  if (lowerPath.includes('\\startup\\') && (ext === '.lnk' || ext === '.bat' || ext === '.exe' || ext === '.vbs' || ext === '.js')) {
    return { detected: true, reason: 'Suspicious persistent startup link/script execution' }
  }

  // 5. PowerShell scripts or command files inside Temp/Downloads folders (High Security)
  if ((ext === '.ps1' || ext === '.bat' || ext === '.cmd' || ext === '.vbs') && (lowerPath.includes('\\temp\\') || lowerPath.includes('\\downloads\\'))) {
    return { detected: true, reason: 'Executable script inside temporary folders (possible downloader)' }
  }

  return { detected: false, reason: '' }
}

export const scanDirectory = async (
  dirPath: string, 
  onProgress: (currentFile: string, scannedCount: number, threatsFound: number) => void,
  onThreatFound: (threatFile: string, threatType: string) => Promise<void>,
  customExclusions: string[] = []
) => {
  let scannedCount = 0
  let threatsFound = 0
  const threatFiles: string[] = []
  const threats: { file: string, type: string }[] = []

  const queue: string[] = [dirPath]

  while (queue.length > 0) {
    const currentPath = queue.shift()!
    try {
      const files = await fs.promises.readdir(currentPath)
      for (const file of files) {
        const fullPath = path.join(currentPath, file)
        
        try {
          const stats = await fs.promises.stat(fullPath)
          
          if (stats.isDirectory()) {
            const dirNameLower = file.toLowerCase()
            const isCustomExcluded = customExclusions.some(ex => {
              if (!ex) return false
              const lowerEx = ex.toLowerCase()
              return dirNameLower === lowerEx || fullPath.toLowerCase().includes(lowerEx)
            })
            if (EXCLUDED_DIRS.has(dirNameLower) || dirNameLower.startsWith('.') || isCustomExcluded) {
              continue
            }
            queue.push(fullPath)
          } else if (stats.isFile()) {
            const isFileExcluded = customExclusions.some(ex => {
              if (!ex) return false
              return fullPath.toLowerCase().includes(ex.toLowerCase())
            })
            if (isFileExcluded) {
              continue
            }
            scannedCount++
            onProgress(fullPath, scannedCount, threatsFound)

            // 1. Signature check via SHA256
            const hash = await hashFile(fullPath)
            if (hash && MALWARE_SIGNATURES.has(hash)) {
              threatsFound++
              threatFiles.push(fullPath)
              const threatType = 'Signature Match (EICAR Test File)'
              threats.push({ file: fullPath, type: threatType })
              try {
                await onThreatFound(fullPath, threatType)
              } catch (e) {
                console.error('Error during signature threat quarantine callback:', e)
              }
              continue
            }

            // 2. Heuristics check
            const heuristic = heuristicCheck(fullPath, file, stats)
            if (heuristic.detected) {
              threatsFound++
              threatFiles.push(fullPath)
              threats.push({ file: fullPath, type: `Heuristic: ${heuristic.reason}` })
              try {
                await onThreatFound(fullPath, `Heuristic: ${heuristic.reason}`)
              } catch (e) {
                console.error('Error during heuristic threat quarantine callback:', e)
              }
            }
          }
        } catch (err) {
          // File skipped silently (permission/locks)
        }
      }
    } catch (err) {
      // Directory skipped silently
    }
  }
  
  return { scannedCount, threatsFound, threatFiles, threats }
}
