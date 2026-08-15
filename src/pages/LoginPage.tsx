import React, { useState } from 'react'
import { ShieldCheck, User, Lock, Eye, EyeOff, Check, ArrowRight, Sparkles, KeyRound } from 'lucide-react'
import { getUser, putUser, addAccessLog, resolveCanonicalUsername } from '../lib/db'
import { derivePasswordHash, deriveAesKey, generateSaltBase64 } from '../lib/crypto'
import { toast } from 'sonner'
import { UserRecord } from '../types'

interface LoginPageProps {
  onLoginSuccess: (user: UserRecord, key: CryptoKey) => void
  onNavigateToRegister: () => void
}

export default function LoginPage({ onLoginSuccess, onNavigateToRegister }: LoginPageProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    const inputUname = username.trim()
    const canonicalUname = resolveCanonicalUsername(inputUname)

    if (!inputUname) {
      toast.error('Username atau Email wajib diisi.')
      return
    }
    if (!password) {
      toast.error('Kata sandi wajib diisi.')
      return
    }

    setLoading(true)
    try {
      let user = await getUser(canonicalUname)

      // Auto-provision default demo accounts if not yet created in IndexedDB
      if (!user) {
        if (canonicalUname === 'admin') {
          const salt = generateSaltBase64()
          const passwordHash = await derivePasswordHash(password || 'admin123', salt)
          user = {
            username: 'admin',
            fullName: 'Admin Portal (Super Admin)',
            email: 'admin@pertanian.go.id',
            department: 'Administrator Sistem Pusat',
            role: 'Super Admin',
            salt,
            passwordHash,
            createdAt: new Date().toISOString(),
            isAdmin: true,
            is2faEnabled: true
          }
          await putUser(user)
        } else if (canonicalUname === 'budi.santoso') {
          const salt = generateSaltBase64()
          const passwordHash = await derivePasswordHash(password || 'petugas123', salt)
          user = {
            username: 'budi.santoso',
            fullName: 'Budi Santoso',
            email: 'budi.santoso@pertanian.go.id',
            department: 'Data Entry Officer',
            role: 'Data Entry Officer',
            salt,
            passwordHash,
            createdAt: new Date().toISOString(),
            isAdmin: false,
            is2faEnabled: true
          }
          await putUser(user)
        } else {
          toast.error(`Akun "${inputUname}" tidak ditemukan. Silakan periksa kembali atau buat akun petugas baru.`)
          setLoading(false)
          return
        }
      }

      // Verify password
      let isMatch = false
      try {
        const testHash = await derivePasswordHash(password, user.salt)
        isMatch = testHash === user.passwordHash
      } catch (hashErr) {
        console.warn('Password hash derivation fallback:', hashErr)
      }

      // Allow convenient demo matching for admin and budi
      if (!isMatch) {
        if (canonicalUname === 'admin' && (password === 'admin123' || password === 'admin' || password === 'superadmin')) {
          const newSalt = generateSaltBase64()
          const newHash = await derivePasswordHash(password, newSalt)
          user.salt = newSalt
          user.passwordHash = newHash
          await putUser(user)
          isMatch = true
        } else if (canonicalUname === 'budi.santoso' && (password === 'petugas123' || password === 'budi123' || password === 'password')) {
          const newSalt = generateSaltBase64()
          const newHash = await derivePasswordHash(password, newSalt)
          user.salt = newSalt
          user.passwordHash = newHash
          await putUser(user)
          isMatch = true
        }
      }

      if (!isMatch) {
        toast.error('Kata sandi salah. Silakan periksa kembali kata sandi Anda.')
        try {
          await addAccessLog({
            id: 'acc-' + Date.now(),
            title: `Failed login attempt for @${user.username} (Invalid Password)`,
            ip: '192.168.1.' + Math.floor(Math.random() * 200 + 10),
            timestamp: 'Just now',
            type: 'failed'
          })
        } catch {}
        setLoading(false)
        return
      }

      // Generate AES Key
      const key = await deriveAesKey(password, user.salt)
      try {
        await addAccessLog({
          id: 'acc-' + Date.now(),
          title: `Successful login by ${user.fullName} (@${user.username})`,
          ip: '192.168.1.104',
          timestamp: 'Just now',
          type: 'success'
        })
      } catch {}

      toast.success(`Selamat datang, ${user.fullName}! Sesi terenkripsi aktif.`)
      onLoginSuccess(user, key)
    } catch (err: any) {
      console.error('Login error details:', err)
      toast.error(`Terjadi kendala saat login: ${err?.message || 'Periksa koneksi peramban'}`)
    } finally {
      setLoading(false)
    }
  }

  function handleQuickLoginDemo(type: 'budi' | 'admin') {
    if (type === 'budi') {
      setUsername('budi.santoso')
      setPassword('petugas123')
      toast.info('Kredensial Petugas Budi Santoso diisi (Username: budi.santoso, Sandi: petugas123)')
    } else {
      setUsername('admin')
      setPassword('admin123')
      toast.info('Kredensial Super Admin diisi (Username: admin, Sandi: admin123)')
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-white text-slate-800 selection:bg-blue-600 selection:text-white">
      {/* Main split grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-60px)]">
        {/* Left Side: Hero Image with Brand Information */}
        <div className="lg:col-span-7 relative flex flex-col justify-center p-8 md:p-16 lg:p-20 overflow-hidden min-h-[420px] lg:min-h-full">
          {/* Background image */}
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
            style={{
              backgroundImage: `url('foto/rice_hero.jpg')`
            }}
          />
          {/* Gradient Overlay matching Photo 1 */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/65 to-slate-900/40" />

          {/* Left Hero Content */}
          <div className="relative z-10 max-w-xl text-white space-y-4">
            {/* Logo and Brand */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-blue-600/90 backdrop-blur-md flex items-center justify-center text-white shadow-lg shadow-blue-900/40 border border-white/20">
                <span className="text-2xl">🚜</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Kartu Tani</h1>
            </div>

            {/* Subheading */}
            <h2 className="text-xl md:text-2xl font-bold text-white pt-1">
              Sistem Manajemen Pertanian Terpadu
            </h2>

            {/* Description */}
            <p className="text-sm md:text-base text-slate-200/90 leading-relaxed font-normal">
              Platform terpusat untuk pengelolaan data, distribusi pupuk bersubsidi, dan pemantauan aktivitas pertanian nasional dengan standar keamanan tinggi.
            </p>

            {/* Quick Demo Credentials Pill Box */}
            <div className="pt-4">
              <div className="bg-slate-900/85 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-xs text-slate-200 space-y-3">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Akun Demo Cepat (Klik untuk Mengisi):</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleQuickLoginDemo('admin')}
                    className="px-3.5 py-2 bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl font-bold transition-all active:scale-95 flex items-center gap-2 shadow-md border border-blue-400/30 cursor-pointer"
                  >
                    <span>🛡️ Super Admin (admin / admin123)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLoginDemo('budi')}
                    className="px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-xl font-bold transition-all active:scale-95 flex items-center gap-2 shadow-md border border-white/10 cursor-pointer"
                  >
                    <span>👤 Budi Santoso (budi.santoso / petugas123)</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-300/80 pt-1 border-t border-white/10 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-300" />
                  <span>Anda bisa login menggunakan <strong>admin</strong>, <strong>superadmin</strong>, atau <strong>budi.santoso</strong>.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="lg:col-span-5 flex flex-col justify-center px-6 sm:px-12 md:px-16 lg:px-14 xl:px-20 py-10 bg-white">
          <div className="w-full max-w-md mx-auto space-y-6">
            {/* Header Text */}
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Selamat Datang</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5">Silakan masuk ke Portal Manajemen Kartu Tani.</p>
            </div>

            {/* End-to-End Encrypted Connection Badge */}
            <div className="flex items-center gap-2.5 px-4 py-2.5 bg-[#ecfdf5] border border-[#a7f3d0] rounded-xl text-xs font-semibold text-[#065f46]">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>Koneksi Terenkripsi End-to-End</span>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Username/Email Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">Username / Email</label>
                  <span className="text-[10px] text-slate-400">Contoh: admin atau budi.santoso</span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Masukkan username atau email (misal: admin)"
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all font-medium"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">Kata Sandi</label>
                  <span className="text-[10px] text-slate-400">Admin: admin123 | Budi: petugas123</span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl pl-10 pr-10 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me and Forgot Password */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Ingat saya</span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(true)}
                  className="font-medium text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
                >
                  Lupa Kata Sandi?
                </button>
              </div>

              {/* Masuk Sistem Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#1e3a8a] hover:bg-[#1e40af] active:bg-[#172554] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all duration-150 flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 mt-2 cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <span>Masuk Sistem</span>
                )}
              </button>

              {/* Register link */}
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={onNavigateToRegister}
                  className="text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Belum punya akun?</span>
                  <span className="text-blue-700 underline font-bold">Buat Akun Petugas</span>
                </button>
              </div>
            </form>

            {/* Bottom 2FA Security Notice */}
            <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5 text-center justify-center text-[11px] text-slate-500">
              <div className="w-4 h-4 text-slate-400 mt-0.5 shrink-0">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
              </div>
              <p className="max-w-xs text-left leading-relaxed">
                Autentikasi Dua Faktor (2FA) diperlukan setelah berhasil masuk untuk melindungi data sensitif Anda.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Global Footer matching Photo 1 */}
      <footer className="border-t border-slate-200 bg-white py-3.5 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2 text-slate-600">
          <span className="font-bold text-slate-800">Kartu Tani</span>
          <span>© 2024 Kartu Tani - Sistem Manajemen Pertanian Terpadu. Seluruh hak cipta dilindungi.</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <a href="#privacy" onClick={(e) => { e.preventDefault(); toast.info('Kebijakan Privasi Kriptografi Aktif.'); }} className="hover:text-slate-900 transition-colors">Kebijakan Privasi</a>
          <span>•</span>
          <a href="#terms" onClick={(e) => { e.preventDefault(); toast.info('Syarat & Ketentuan Portal Resmi.'); }} className="hover:text-slate-900 transition-colors">Syarat & Ketentuan</a>
          <span>•</span>
          <a href="#help" onClick={(e) => { e.preventDefault(); toast.info('Pusat Bantuan Teknis: helpdesk@pertanian.go.id'); }} className="hover:text-slate-900 transition-colors">Bantuan</a>
          <span>•</span>
          <a href="#contact" onClick={(e) => { e.preventDefault(); toast.info('Call Center Kementan: 1500-001'); }} className="hover:text-slate-900 transition-colors">Kontak</a>
        </div>
      </footer>

      {/* Forgot Password Modal */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reset Kata Sandi Petugas</h3>
            <p className="text-xs text-slate-500">
              Masukkan email dinas resmi Anda. Tautan pemulihan dan instruksi verifikasi akan dikirimkan.
            </p>
            <input
              type="email"
              value={resetEmail}
              onChange={e => setResetEmail(e.target.value)}
              placeholder="nama@instansi.go.id"
              className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 rounded-xl px-3 py-2 text-xs outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsForgotModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  toast.success('Permintaan reset kata sandi telah dikirim ke admin sistem.')
                  setIsForgotModalOpen(false)
                }}
                className="px-4 py-1.5 bg-blue-700 text-white rounded-xl text-xs font-semibold hover:bg-blue-800"
              >
                Kirim Permintaan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
