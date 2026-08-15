import React, { useState } from 'react'
import { getUser, createUser } from '../lib/db'
import { generateSaltBase64, derivePasswordHash, deriveAesKey } from '../lib/crypto'
import { toast } from 'sonner'
import { LogIn, UserPlus, User, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, Wheat, Tractor } from 'lucide-react'

interface AuthFormProps {
  onLogin: (payload: { username: string; key: CryptoKey }) => void
}

export default function AuthForm({ onLogin }: AuthFormProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const uname = username.trim().toLowerCase()
    
    if (!uname) {
      toast.error('Username operator wajib diisi')
      return
    }
    if (password.length < 6) {
      toast.error('Password minimal 6 karakter')
      return
    }

    setLoading(true)
    try {
      if (mode === 'register') {
        const existing = await getUser(uname)
        if (existing) {
          toast.error('Username sudah terdaftar. Silakan pilih username lain atau login.')
          setLoading(false)
          return
        }
        const salt = generateSaltBase64()
        const passwordHash = await derivePasswordHash(password, salt)
        await createUser({
          username: uname,
          salt,
          passwordHash,
          createdAt: new Date().toISOString(),
          isAdmin: false
        })
        toast.success('Registrasi akun Poktan berhasil! Kunci enkripsi sawah telah dibuat. Silakan login.')
        setMode('login')
      } else {
        const user = await getUser(uname)
        if (!user) {
          toast.error('Akun operator tidak ditemukan. Pastikan username sudah terdaftar.')
          setLoading(false)
          return
        }
        const checkHash = await derivePasswordHash(password, user.salt)
        if (checkHash !== user.passwordHash) {
          toast.error('Password salah. Silakan coba lagi.')
          setLoading(false)
          return
        }
        const key = await deriveAesKey(password, user.salt)
        toast.success(`Selamat datang kembali Petugas Poktan @${user.username}!`)
        onLogin({ username: user.username, key })
      }
    } catch (err) {
      console.error(err)
      toast.error('Terjadi kesalahan internal. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full bg-emerald-950/85 backdrop-blur-xl rounded-3xl border border-emerald-700/50 p-6 md:p-8 shadow-2xl relative overflow-hidden">
      {/* Top ambient glow */}
      <div className="absolute top-0 right-0 w-36 h-36 bg-amber-500/15 rounded-full blur-2xl pointer-events-none" />

      {/* Mode Switcher Tabs */}
      <div className="flex bg-emerald-950 p-1.5 rounded-2xl border border-emerald-800/80 mb-6">
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
            mode === 'login'
              ? 'bg-gradient-to-r from-emerald-600 via-green-600 to-amber-600 text-white shadow-lg shadow-emerald-900/50'
              : 'text-emerald-300/60 hover:text-emerald-200'
          }`}
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Masuk Operator</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('register')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
            mode === 'register'
              ? 'bg-gradient-to-r from-emerald-600 via-green-600 to-amber-600 text-white shadow-lg shadow-emerald-900/50'
              : 'text-emerald-300/60 hover:text-emerald-200'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Daftar Poktan Baru</span>
        </button>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <Wheat className="w-5 h-5 text-amber-400" />
          <span>{mode === 'login' ? 'Portal Petugas Sawah' : 'Registrasi Operator Poktan'}</span>
        </h2>
        <p className="text-xs text-emerald-200/70 mt-1 leading-relaxed">
          {mode === 'login'
            ? 'Masukkan username & password untuk membuka dekripsi vault data tani lokal Anda.'
            : 'Buat akun operator baru untuk mulai mendata anggota tani & alokasi pupuk.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Username Field */}
        <div>
          <label className="block text-xs font-bold text-emerald-200 mb-1.5 flex items-center justify-between">
            <span>Username Operator</span>
            <span className="text-[10px] text-emerald-400/60 font-normal">Huruf kecil, tanpa spasi</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-500">
              <Tractor className="w-4 h-4 text-emerald-400" />
            </div>
            <input
              type="text"
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="contoh: petugas_sawah_01"
              className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-emerald-100 placeholder-emerald-600/70 outline-none transition-all"
            />
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-emerald-200 mb-1.5 flex items-center justify-between">
            <span>Password Kunci</span>
            <span className="text-[10px] text-emerald-400/60 font-normal">Min. 6 karakter</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-500">
              <Lock className="w-4 h-4 text-emerald-400" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-10 py-2.5 text-sm text-emerald-100 placeholder-emerald-600/70 outline-none transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-emerald-400 hover:text-emerald-200 transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-3 py-3 px-4 bg-gradient-to-r from-amber-500 via-emerald-600 to-green-600 hover:from-amber-400 hover:to-emerald-500 text-emerald-950 font-black text-sm rounded-xl shadow-lg shadow-emerald-950/80 hover:shadow-amber-500/20 flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-emerald-950/30 border-t-emerald-950 rounded-full animate-spin" />
          ) : (
            <>
              <span>{mode === 'login' ? 'Masuk ke Portal Kartu Tani' : 'Daftarkan Akun Operator'}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Info Banner */}
        <div className="mt-4 pt-4 border-t border-emerald-800/60 flex items-center gap-2 text-[11px] text-emerald-300/70 justify-center">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Kunci enkripsi diturunkan di RAM memori browser Anda.</span>
        </div>
      </form>
    </div>
  )
}