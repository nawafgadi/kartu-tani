/**
 * IndexedDB helper for users, farmers, activity logs, access logs, and security settings.
 */

import { UserRecord, FarmerRecord, ActivityLogItem, AccessLogItem, SecuritySettings } from '../types'
import { generateSaltBase64, derivePasswordHash, deriveAesKey, encryptString, sha256Base64 } from './crypto'

const DB_NAME = 'kartu-tani-v2-db'
const DB_VERSION = 2

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('users')) {
        db.createObjectStore('users', { keyPath: 'username' })
      }
      if (!db.objectStoreNames.contains('farmers')) {
        const store = db.createObjectStore('farmers', { keyPath: 'id', autoIncrement: true })
        store.createIndex('ktpHash', 'ktpHash', { unique: false })
        store.createIndex('kkHash', 'kkHash', { unique: false })
        store.createIndex('status', 'status', { unique: false })
      }
      if (!db.objectStoreNames.contains('activityLogs')) {
        db.createObjectStore('activityLogs', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('accessLogs')) {
        db.createObjectStore('accessLogs', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

/**
 * Normalizes input usernames/aliases to canonical username.
 */
export function resolveCanonicalUsername(input: string): string {
  const raw = (input || '').toLowerCase().trim()
  const clean = raw.replace(/[\s._-]+/g, '')

  if (
    raw === 'admin' ||
    raw === 'super admin' ||
    clean === 'superadmin' ||
    clean === 'administrator' ||
    clean === 'super' ||
    raw.includes('admin@') ||
    raw.includes('superadmin@')
  ) {
    return 'admin'
  }

  if (
    raw === 'budi' ||
    raw === 'budi santoso' ||
    clean === 'budisantoso' ||
    raw.includes('budi.santoso@') ||
    raw.includes('budi@')
  ) {
    return 'budi.santoso'
  }

  return raw
}

/**
 * Seed initial sample data matching the screenshots if database is fresh.
 */
export async function seedInitialDataIfNeeded(): Promise<void> {
  const db = await openDB()

  // Ensure Admin user always exists
  try {
    const saltAdmin = generateSaltBase64()
    const passwordHashAdmin = await derivePasswordHash('admin123', saltAdmin)
    const userAdmin: UserRecord = {
      username: 'admin',
      fullName: 'Admin Portal (Super Admin)',
      email: 'admin@pertanian.go.id',
      nik: '3201010101900001',
      department: 'Administrator Sistem Pusat',
      role: 'Super Admin',
      salt: saltAdmin,
      passwordHash: passwordHashAdmin,
      createdAt: new Date().toISOString(),
      isAdmin: true,
      is2faEnabled: true
    }
    await putUser(userAdmin)
  } catch (e) {
    console.error('Seed Admin error:', e)
  }

  // Ensure Budi user always exists
  try {
    const salt1 = generateSaltBase64()
    const passwordHash1 = await derivePasswordHash('petugas123', salt1)
    const user1: UserRecord = {
      username: 'budi.santoso',
      fullName: 'Budi Santoso',
      email: 'budi.santoso@pertanian.go.id',
      nik: '3201011205880001',
      department: 'Data Entry Officer',
      role: 'Data Entry Officer',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      salt: salt1,
      passwordHash: passwordHash1,
      createdAt: new Date().toISOString(),
      isAdmin: false,
      is2faEnabled: true
    }
    await putUser(user1)
  } catch (e) {
    console.error('Seed Budi error:', e)
  }

  // Check if farmers exist
  const existingFarmers = await getAllFarmers()
  if (existingFarmers.length === 0) {
    const salt = generateSaltBase64()
    const key1 = await deriveAesKey('admin123', salt)

    const sampleFarmers = [
      {
        name: 'Budi Santoso',
        ktp: '3201012345678901',
        kk: '3201019988776655',
        address: 'Dusun Sukamaju RT 02/RW 03, Kec. Cibinong',
        province: 'Jawa Barat',
        regency: 'Kabupaten Bogor',
        district: 'Cibinong',
        village: 'Sukamaju',
        landSize: '1.5 Ha',
        commodity: 'Padi Sawah',
        poktanName: 'Poktan Makmur Tani',
        fertilizerQuota: { urea: 350, npk: 200, organik: 100 },
        status: 'Verified' as const,
        createdBy: 'A. Wijaya (Staff)',
        createdAt: '2023-10-24T10:45:00.000Z',
        recordId: '#KT-2023-09A1'
      },
      {
        name: 'Siti Aminah',
        ktp: '3201019876543210',
        kk: '3201018877665544',
        address: 'Jl. Raya Sawah Hijau No. 14, Kec. Sukaraja',
        province: 'Jawa Barat',
        regency: 'Kabupaten Bogor',
        district: 'Sukaraja',
        village: 'Cadas',
        landSize: '0.8 Ha',
        commodity: 'Jagung Hibrida',
        poktanName: 'Poktan Sumber Rejeki',
        fertilizerQuota: { urea: 200, npk: 150, organik: 50 },
        status: 'Pending' as const,
        createdBy: 'R. Pratama (Admin)',
        createdAt: '2023-10-22T09:12:00.000Z',
        recordId: '#KT-2023-04B2'
      },
      {
        name: 'Joko Widodo',
        ktp: '3321011122334455',
        kk: '3321017766554433',
        address: 'Desa Karangrowo, RT 01/RW 02, Kec. Undaan',
        province: 'Jawa Tengah',
        regency: 'Kabupaten Kudus',
        district: 'Undaan',
        village: 'Karangrowo',
        landSize: '2.4 Ha',
        commodity: 'Padi Sawah (Inpari 32)',
        poktanName: 'Poktan Tani Jaya Abadi',
        fertilizerQuota: { urea: 500, npk: 300, organik: 200 },
        status: 'Verified' as const,
        createdBy: 'A. Wijaya (Staff)',
        createdAt: '2023-10-15T08:30:00.000Z',
        recordId: '#KT-2023-11C3'
      },
      {
        name: 'Agus Setiawan',
        ktp: '3404015566778899',
        kk: '3404014433221100',
        address: 'Dusun Godean Krajan No. 88, Kec. Godean',
        province: 'DI Yogyakarta',
        regency: 'Kabupaten Sleman',
        district: 'Godean',
        village: 'Sidoagung',
        landSize: '0.5 Ha',
        commodity: 'Bawang Merah',
        poktanName: 'Poktan Sido Makmur',
        fertilizerQuota: { urea: 100, npk: 100, organik: 50 },
        status: 'Revoked' as const,
        createdBy: 'System (Auto)',
        createdAt: '2023-10-10T16:30:00.000Z',
        recordId: 'REQ-991A'
      },
      {
        name: 'Sri Wahyuni',
        ktp: '3505019900112233',
        kk: '3505016655443322',
        address: 'Desa Tumpakkepuh, RT 04/RW 01, Kec. Bakung',
        province: 'Jawa Timur',
        regency: 'Kabupaten Blitar',
        district: 'Bakung',
        village: 'Tumpakkepuh',
        landSize: '1.2 Ha',
        commodity: 'Kedelai & Jagung',
        poktanName: 'Poktan Tani Mulyo',
        fertilizerQuota: { urea: 250, npk: 180, organik: 80 },
        status: 'Verified' as const,
        createdBy: 'R. Pratama (Admin)',
        createdAt: '2023-10-05T14:15:00.000Z',
        recordId: '#KT-2023-01D5'
      }
    ]

    for (const f of sampleFarmers) {
      const ktpHash = await sha256Base64(f.ktp)
      const kkHash = await sha256Base64(f.kk)
      const payload = JSON.stringify({ ktp: f.ktp, kk: f.kk })
      const { ciphertext, iv } = await encryptString(payload, key1)

      await addFarmer({
        name: f.name,
        nikDisplay: f.ktp,
        ktpHash,
        kkHash,
        ciphertext,
        iv,
        address: f.address,
        province: f.province,
        regency: f.regency,
        district: f.district,
        village: f.village,
        landSize: f.landSize,
        commodity: f.commodity,
        poktanName: f.poktanName,
        fertilizerQuota: f.fertilizerQuota,
        status: f.status,
        createdBy: f.createdBy,
        createdAt: f.createdAt,
        recordId: f.recordId
      })
    }
  }

  // Check activity logs
  const existingActLogs = await getActivityLogs()
  if (existingActLogs.length === 0) {
    const initialActivityLogs: ActivityLogItem[] = [
      {
        id: 'act-1',
        user: 'Budi Santoso',
        action: 'Added new farmer profile',
        recordId: '#KT-2023-09A1',
        timestamp: '10:45 AM, Today',
        status: 'Verified'
      },
      {
        id: 'act-2',
        user: 'Siti Aminah',
        action: 'Updated land parcel details',
        recordId: '#KT-2023-04B2',
        timestamp: '09:12 AM, Today',
        status: 'Verified'
      },
      {
        id: 'act-3',
        user: 'System Auto-Sync',
        action: 'Batch data upload from regional office',
        recordId: 'BATCH-8890',
        timestamp: '08:00 AM, Today',
        status: 'Pending'
      },
      {
        id: 'act-4',
        user: 'Agus Setiawan',
        action: 'Requested credential reset',
        recordId: 'REQ-991A',
        timestamp: 'Yesterday, 16:30 PM',
        status: 'Action Req.'
      }
    ]

    for (const log of initialActivityLogs) {
      await addActivityLog(log)
    }
  }

  // Check access logs
  const existingAccLogs = await getAccessLogs()
  if (existingAccLogs.length === 0) {
    const initialAccessLogs: AccessLogItem[] = [
      {
        id: 'acc-1',
        title: 'Successful login by Admin_JSmith',
        ip: '192.168.1.104',
        timestamp: '10 mins ago',
        type: 'success'
      },
      {
        id: 'acc-2',
        title: 'Failed login attempt (Invalid Password)',
        ip: '45.33.12.99',
        timestamp: '2 hours ago',
        type: 'failed'
      },
      {
        id: 'acc-3',
        title: 'System Policy Updated',
        ip: 'System',
        timestamp: '1 day ago',
        type: 'policy'
      }
    ]

    for (const acc of initialAccessLogs) {
      await addAccessLog(acc)
    }
  }
}

// User CRUD
export async function getUser(username: string): Promise<UserRecord | undefined> {
  const canonical = resolveCanonicalUsername(username)
  const db = await openDB()

  return new Promise((resolve, reject) => {
    const tx = db.transaction('users', 'readonly')
    const store = tx.objectStore('users')
    const req = store.get(canonical)
    req.onsuccess = () => {
      if (req.result) {
        resolve(req.result)
      } else {
        // Fallback try raw username
        const raw = username.toLowerCase().trim()
        if (raw !== canonical) {
          const tx2 = db.transaction('users', 'readonly')
          const store2 = tx2.objectStore('users')
          const req2 = store2.get(raw)
          req2.onsuccess = () => resolve(req2.result)
          req2.onerror = () => resolve(undefined)
        } else {
          resolve(undefined)
        }
      }
    }
    req.onerror = () => reject(req.error)
  })
}

export async function putUser(user: UserRecord): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('users', 'readwrite')
    const store = tx.objectStore('users')
    const req = store.put({ ...user, username: user.username.toLowerCase().trim() })
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export async function createUser(user: UserRecord): Promise<void> {
  return putUser(user)
}

export async function updateUser(user: UserRecord): Promise<void> {
  return putUser(user)
}

// Farmer CRUD
export async function addFarmer(record: FarmerRecord): Promise<number> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readwrite')
    const store = tx.objectStore('farmers')
    const req = store.add(record)
    req.onsuccess = () => resolve(req.result as number)
    req.onerror = () => reject(req.error)
  })
}

export async function updateFarmer(record: FarmerRecord): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readwrite')
    const store = tx.objectStore('farmers')
    const req = store.put(record)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export async function deleteFarmer(id: number): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readwrite')
    const store = tx.objectStore('farmers')
    const req = store.delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export async function getAllFarmers(): Promise<FarmerRecord[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readonly')
    const store = tx.objectStore('farmers')
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

export async function findFarmerByHashes(ktpHash: string, kkHash: string): Promise<FarmerRecord | undefined> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readonly')
    const store = tx.objectStore('farmers')
    const indexKtp = store.index('ktpHash')
    const req = indexKtp.get(ktpHash)
    req.onsuccess = () => {
      if (req.result) return resolve(req.result)
      const indexKk = store.index('kkHash')
      const req2 = indexKk.get(kkHash)
      req2.onsuccess = () => resolve(req2.result)
      req2.onerror = () => reject(req2.error)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function getFarmerCount(): Promise<number> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readonly')
    const store = tx.objectStore('farmers')
    const req = store.count()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function getAllFarmerHashes(): Promise<{ ktpHashes: Set<string>; kkHashes: Set<string> }> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readonly')
    const store = tx.objectStore('farmers')
    const ktpHashes = new Set<string>()
    const kkHashes = new Set<string>()
    
    const req = store.openCursor()
    req.onsuccess = (e) => {
      const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result
      if (cursor) {
        if (cursor.value.ktpHash) ktpHashes.add(cursor.value.ktpHash)
        if (cursor.value.kkHash) kkHashes.add(cursor.value.kkHash)
        cursor.continue()
      } else {
        resolve({ ktpHashes, kkHashes })
      }
    }
    req.onerror = () => reject(req.error)
  })
}

export async function addFarmersBatch(records: FarmerRecord[]): Promise<void> {
  if (records.length === 0) return
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('farmers', 'readwrite')
    const store = tx.objectStore('farmers')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    
    for (const record of records) {
      store.add(record)
    }
  })
}

// Activity Logs CRUD
export async function getActivityLogs(): Promise<ActivityLogItem[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('activityLogs', 'readonly')
    const store = tx.objectStore('activityLogs')
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

export async function addActivityLog(log: ActivityLogItem): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('activityLogs', 'readwrite')
    const store = tx.objectStore('activityLogs')
    const req = store.put(log)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

// Access Logs CRUD
export async function getAccessLogs(): Promise<AccessLogItem[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accessLogs', 'readonly')
    const store = tx.objectStore('accessLogs')
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

export async function addAccessLog(log: AccessLogItem): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accessLogs', 'readwrite')
    const store = tx.objectStore('accessLogs')
    const req = store.put(log)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

// Security Settings
export async function getSecuritySettings(): Promise<SecuritySettings> {
  const defaultSettings: SecuritySettings = {
    firewallActive: true,
    dataEncryptionEnforced: true,
    activeThreatsCount: 0,
    twoFactorAuth: true,
    authenticatorConfigured: true,
    smsVerification: false,
    sessionTimeoutMinutes: 30
  }

  const db = await openDB()
  return new Promise((resolve) => {
    const tx = db.transaction('settings', 'readonly')
    const store = tx.objectStore('settings')
    const req = store.get('security')
    req.onsuccess = () => {
      if (req.result?.value) {
        resolve(req.result.value)
      } else {
        resolve(defaultSettings)
      }
    }
    req.onerror = () => resolve(defaultSettings)
  })
}

export async function saveSecuritySettings(settings: SecuritySettings): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('settings', 'readwrite')
    const store = tx.objectStore('settings')
    const req = store.put({ key: 'security', value: settings })
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}