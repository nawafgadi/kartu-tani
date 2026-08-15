export interface UserRecord {
  username: string
  fullName: string
  email: string
  nik?: string
  department?: string
  role?: string
  avatar?: string
  salt: string
  passwordHash: string
  createdAt: string
  isAdmin?: boolean
  is2faEnabled?: boolean
}

export type FarmerStatus = 'Verified' | 'Pending' | 'Revoked'

export interface FarmerRecord {
  id?: number
  name: string
  nikDisplay?: string // masked or plain if decrypted
  ktpHash: string
  kkHash: string
  ciphertext: string
  iv: string
  address: string
  province?: string
  regency?: string
  district?: string
  village?: string
  landSize?: string
  commodity?: string
  poktanName?: string
  fertilizerQuota?: {
    urea?: number
    npk?: number
    organik?: number
  }
  status: FarmerStatus
  createdBy: string
  createdAt: string
  recordId?: string
}

export interface ActivityLogItem {
  id: string
  user: string
  action: string
  recordId: string
  timestamp: string
  status: 'Verified' | 'Pending' | 'Action Req.' | 'System'
}

export interface AccessLogItem {
  id: string
  title: string
  ip: string
  timestamp: string
  type: 'success' | 'failed' | 'system' | 'policy'
}

export interface SecuritySettings {
  firewallActive: boolean
  dataEncryptionEnforced: boolean
  activeThreatsCount: number
  twoFactorAuth: boolean
  authenticatorConfigured: boolean
  smsVerification: boolean
  sessionTimeoutMinutes: number
}
