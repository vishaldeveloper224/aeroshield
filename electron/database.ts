import sqlite3 from 'sqlite3'
import path from 'path'
import { app } from 'electron'
import fs from 'fs'

const dbPath = path.join(app.getPath('userData'), 'aeroshield.db')

export const initDB = () => {
  return new Promise<sqlite3.Database>((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database', err)
        reject(err)
      } else {
        console.log('Database connected')
        db.serialize(() => {
          db.run(
            `CREATE TABLE IF NOT EXISTS scan_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              scan_type TEXT,
              files_scanned INTEGER,
              threats_found INTEGER,
              duration_ms INTEGER,
              timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`
          )
          db.run(
            `CREATE TABLE IF NOT EXISTS quarantine (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              file_name TEXT,
              original_path TEXT,
              detection TEXT,
              timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            (err) => {
              if (err) {
                console.error('Error creating table', err)
                reject(err)
              } else {
                resolve(db)
              }
            }
          )
        })
      }
    })
  })
}

export const logScanResult = (db: sqlite3.Database, data: any) => {
  const stmt = db.prepare('INSERT INTO scan_logs (scan_type, files_scanned, threats_found, duration_ms) VALUES (?, ?, ?, ?)')
  stmt.run(data.scanType, data.filesScanned, data.threatsFound, data.durationMs)
  stmt.finalize()
}

export const getScanHistory = (db: sqlite3.Database): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM scan_logs ORDER BY timestamp DESC LIMIT 50', (err, rows) => {
      if (err) {
        reject(err)
      } else {
        resolve(rows)
      }
    })
  })
}

export const addQuarantineItem = (db: sqlite3.Database, name: string, originalPath: string, detection: string): Promise<number> => {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare('INSERT INTO quarantine (file_name, original_path, detection) VALUES (?, ?, ?)')
    stmt.run(name, originalPath, detection, function(err) {
      if (err) reject(err)
      else resolve(this.lastID)
    })
    stmt.finalize()
  })
}

export const getQuarantineItems = (db: sqlite3.Database): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM quarantine ORDER BY timestamp DESC', (err, rows) => {
      if (err) reject(err)
      else resolve(rows)
    })
  })
}

export const deleteQuarantineItem = (db: sqlite3.Database, id: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM quarantine WHERE id = ?', id, (err) => {
      if (err) reject(err)
      else resolve()
    })
  })
}

export const getQuarantineItemById = (db: sqlite3.Database, id: number): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM quarantine WHERE id = ?', id, (err, row) => {
      if (err) reject(err)
      else resolve(row)
    })
  })
}
