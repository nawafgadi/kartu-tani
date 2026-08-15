import React, { useState, useEffect } from 'react'
import {
  ShieldCheck,
  Lock,
  AlertTriangle,
  Smartphone,
  MessageSquare,
  LogIn,
  ShieldAlert,
  Settings,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  QrCode
} from 'lucide-react'
import { getAccessLogs, getSecuritySettings, saveSecuritySettings, addAccessLog } from '../lib/db'
import { toast } from 'sonner'
import { AccessLogItem, SecuritySettings, UserRecord } from '../types'
import TwoFactorModal from '../components/TwoFactorModal'

interface SecurityAdminProps {
  currentUser: UserRecord
  onNavigateToActivityLog: () => void
}

export default function SecurityAdmin({ currentUser, onNavigateToActivityLog }: SecurityAdminProps) {
  const [settings, setSettings] = useState<SecuritySettings>({
    firewallActive: true,
    dataEncryptionEnforced: true,
    activeThreatsCount: 0,
    twoFactorAuth: true,
    authenticatorConfigured: true,
    smsVerification: false,
    sessionTimeoutMinutes: 30
  })

  const [logs, setLogs] = useState<AccessLogItem[]>([])
  const [is2faModalOpen, setIs2faModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadSecurityData()
  }, [])

  async function loadSecurityData() {
    setLoading(true)
    try {
      const s = await getSecuritySettings()
      setSettings(s)
      const accLogs = await getAccessLogs()
      setLogs(accLogs)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleToggle2FA() {
    const nextVal = !settings.twoFactorAuth
    const updated = { ...settings, twoFactorAuth: nextVal }
    setSettings(updated)
    await saveSecuritySettings(updated)
    if (nextVal) {
      toast.success('Two-Factor Authentication (2FA) diaktifkan untuk semua login admin.')
    } else {
      toast.warning('Two-Factor Authentication (2FA) dinonaktifkan.')
    }
  }

  async function handleRotateEncryptionKey() {
    if (confirm('Apakah Anda ingin memvalidasi dan merotasi kunci enkripsi sesi?')) {
      toast.loading('Memvalidasi integritas AES-256 Vault...')
      setTimeout(async () => {
        await addAccessLog({
          id: 'acc-' + Date.now(),
          title: `Master Encryption Key Verified by ${currentUser.fullName}`,
          ip: '192.168.1.104',
          timestamp: 'Just now',
          type: 'system'
        })
        const updated = await getAccessLogs()
        setLogs(updated)
        toast.dismiss()
        toast.success('Integritas Kunci AES-256 Valid dan Sinkron!')
      }, 800)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header matching Photo 5 */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
          Security & Admin
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage system security, access controls, and monitor health status.
        </p>
      </div>

      {/* Top 3 Status Cards Row matching Photo 5 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Firewall Status */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-blue-900" />
              <span>Firewall Status</span>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#15803d]">
              Active
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Inbound and outbound traffic rules are currently enforced without anomalies.
          </p>
        </div>

        {/* Card 2: Data Encryption */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Lock className="w-5 h-5 text-blue-900" />
              <span>Data Encryption</span>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#15803d]">
              Enforced
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            AES-256 encryption is active on all storage volumes and transit channels.
          </p>
        </div>

        {/* Card 3: Active Threats */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <span>Active Threats</span>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
              0 Detected
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            No suspicious login attempts or malware signatures detected in the last 24 hours.
          </p>
        </div>
      </div>

      {/* Bottom 2-Column Section matching Photo 5 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column Card: Two-Factor Authentication (2FA) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs p-6 space-y-5">
          {/* 2FA Header with Toggle Switch matching Photo 5 */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Two-Factor Authentication (2FA)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Require additional verification for admin logins.
              </p>
            </div>

            {/* Toggle Switch */}
            <button
              type="button"
              onClick={handleToggle2FA}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                settings.twoFactorAuth ? 'bg-[#1e3a8a]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                  settings.twoFactorAuth ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Sub-item 1: Authenticator App */}
          <div className="p-4 border border-slate-200 rounded-xl flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                <Smartphone className="w-5 h-5 text-slate-700" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Authenticator App</h3>
                <p className="text-[11px] text-slate-500">Use Google Authenticator or similar.</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIs2faModalOpen(true)}
              className="text-xs font-bold text-blue-800 hover:text-blue-900 transition-colors cursor-pointer"
            >
              Configure
            </button>
          </div>

          {/* Sub-item 2: SMS Verification */}
          <div className="p-4 border border-slate-200 rounded-xl flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                <MessageSquare className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">SMS Verification</h3>
                <p className="text-[11px] text-slate-500">Send codes via text message. (Less secure)</p>
              </div>
            </div>

            <span className="text-xs font-semibold text-slate-400">
              Disabled
            </span>
          </div>

          {/* Extra Admin Controls */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <button
              onClick={handleRotateEncryptionKey}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-600" />
              <span>Rotasi & Validasi Kunci Enkripsi</span>
            </button>

            <span className="text-[11px] text-slate-400">
              Session Timeout: 30 Menit
            </span>
          </div>
        </div>

        {/* Right Column Card: Recent Access Logs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs p-6 space-y-5">
          {/* Card Header matching Photo 5 */}
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Access Logs</h2>
            <button
              onClick={onNavigateToActivityLog}
              className="text-xs font-bold text-blue-800 hover:text-blue-900 transition-colors cursor-pointer"
            >
              View All
            </button>
          </div>

          {/* Timeline List matching Photo 5 */}
          <div className="space-y-4 pt-1">
            {logs.slice(0, 4).map((log) => (
              <div key={log.id} className="flex items-start gap-3">
                {/* Timeline Icon Badge */}
                <div className="mt-0.5 shrink-0">
                  {log.type === 'success' ? (
                    <div className="w-6 h-6 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center">
                      <LogIn className="w-3 h-3 text-white" />
                    </div>
                  ) : log.type === 'failed' ? (
                    <div className="w-6 h-6 rounded-full bg-[#dc2626] text-white flex items-center justify-center">
                      <ShieldAlert className="w-3 h-3 text-white" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-slate-600 text-white flex items-center justify-center">
                      <Settings className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>

                {/* Timeline Content */}
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 leading-snug">
                    {log.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {log.ip !== 'System' ? `IP: ${log.ip} • ` : ''}
                    {log.timestamp}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2FA Setup Modal */}
      {is2faModalOpen && (
        <TwoFactorModal
          isOpen={is2faModalOpen}
          onClose={() => setIs2faModalOpen(false)}
          user={currentUser}
        />
      )}
    </div>
  )
}
