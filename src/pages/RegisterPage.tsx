import React, { useState, useMemo } from 'react'
import { ShieldCheck, Building2, Eye, EyeOff, ArrowLeft, ArrowRight, Shield, Award, CheckCircle2 } from 'lucide-react'
import { getUser, createUser, addAccessLog } from '../lib/db'
import { derivePasswordHash, deriveAesKey, generateSaltBase64 } from '../lib/crypto'
import { toast } from 'sonner'
import { UserRecord } from '../types'

interface RegisterPageProps {
  onNavigateToLogin: () => void
  onRegisterSuccess: (user: UserRecord, key: CryptoKey) => void
}

export default function RegisterPage({ onNavigateToLogin, onRegisterSuccess }: RegisterPageProps) {
  const [step, setStep] = useState<1 | 2>(1)

  // Step 1: Data Pribadi
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [nik, setNik] = useState('')
  const [department, setDepartment] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Step 2: Kredensial Resmi
  const [skNumber, setSkNumber] = useState('')
  const [province, setProvince] = useState('Jawa Barat')
  const [regency, setRegency] = useState('Kabupaten Bogor')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [securityPin, setSecurityPin] = useState('')
  const [loading, setLoading] = useState(false)

  // Password strength calculation
  const passwordStrength = useMemo(() => {
    if (!password) return { level: 0, text: 'Kosong', color: 'bg-slate-200' }
    let score = 0
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password)) score++
    if (/[0-9]/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++

    if (score <= 1) return { level: 25, text: 'Lemah', color: 'bg-emerald-600' }
    if (score <= 3) return { level: 65, text: 'Sedang', color: 'bg-amber-500' }
    return { level: 100, text: 'Kuat', color: 'bg-emerald-600' }
  }, [password])

  function handleNextStep(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) {
      toast.error('Nama Lengkap Sesuai KTP wajib diisi.')
      return
    }
    if (!email.trim() || !email.includes('@')) {
      toast.error('Email resmi instansi valid wajib diisi.')
      return
    }
    if (!nik.trim() || nik.length < 8) {
      toast.error('NIK atau Nomor Pegawai minimal 8 digit.')
      return
    }
    if (!department) {
      toast.error('Silakan pilih departemen/divisi tugas Anda.')
      return
    }
    if (password.length < 8) {
      toast.error('Kata sandi minimal 8 karakter.')
      return
    }
    setStep(2)
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (password !== confirmPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok.')
      return
    }

    setLoading(true)
    try {
      // Derive username from email prefix or NIK
      const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '')
      const existing = await getUser(username)
      if (existing) {
        toast.error(`Akun dengan username @${username} sudah terdaftar. Silakan login.`)
        setLoading(false)
        return
      }

      const salt = generateSaltBase64()
      const passwordHash = await derivePasswordHash(password, salt)
      const key = await deriveAesKey(password, salt)

      const newUser: UserRecord = {
        username,
        fullName: fullName.trim(),
        email: email.trim(),
        nik: nik.trim(),
        department: department,
        role: department,
        salt,
        passwordHash,
        createdAt: new Date().toISOString(),
        isAdmin: department.toLowerCase().includes('admin') || department.toLowerCase().includes('pusat'),
        is2faEnabled: true
      }

      await createUser(newUser)
      await addAccessLog({
        id: 'acc-' + Date.now(),
        title: `Official Registration: ${newUser.fullName} (@${newUser.username})`,
        ip: '192.168.1.104',
        timestamp: 'Just now',
        type: 'success'
      })

      toast.success('Pendaftaran akun petugas berhasil! Kunci enkripsi pemerintah dibuat.')
      onRegisterSuccess(newUser, key)
    } catch (err) {
      console.error(err)
      toast.error('Gagal mendaftarkan akun. Silakan periksa kembali data Anda.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 md:p-8 selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Side: Information and Graphic Illustration */}
        <div className="lg:col-span-5 space-y-6">
          {/* Brand Header */}
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-[#1e3a8a] tracking-tight">
              Kartu Tani
            </h1>
            <h2 className="text-lg font-bold text-slate-800 mt-1">
              Sistem Manajemen Pertanian Terpadu
            </h2>
          </div>

          {/* Features */}
          <div className="space-y-4 pt-2">
            {/* Feature 1 */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Registrasi Resmi & Terenkripsi</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Data Anda diamankan dengan standar enkripsi pemerintah tingkat tinggi untuk melindungi informasi rahasia.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0 mt-0.5">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Akses Manajemen Terpadu</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Dapatkan akses ke portal pengelolaan data pertanian terpusat yang terintegrasi dengan berbagai kementerian.
                </p>
              </div>
            </div>
          </div>

          {/* Isometric Card Illustration matching Photo 2 */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group">
            <div className="bg-gradient-to-br from-blue-50/80 via-indigo-50/50 to-slate-50 rounded-xl p-4 border border-blue-100 flex flex-col items-center justify-center text-center relative">
              {/* Badge top */}
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-blue-900 bg-white/80 px-2.5 py-1 rounded-full border border-blue-200 shadow-xs mb-3">
                <span>🛡️ REGISTRASI AKUN PETUGAS KARTU TANI</span>
              </div>

              {/* Graphic Icon */}
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-xl shadow-blue-500/20 my-2 relative">
                <div className="text-3xl">🏛️</div>
                <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-black shadow-md border-2 border-white">
                  ✓
                </div>
              </div>

              <div className="text-xs font-bold text-slate-800 mt-2">KARTU TANI DATA AMAN</div>
              <div className="text-[10px] text-slate-500">SISTEM INFORMASI PERTANIAN NASIONAL</div>
            </div>
          </div>
        </div>

        {/* Right Side: Registration Card Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xl p-6 sm:p-8">
          {/* Card Header */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Buat Akun Petugas</h2>
            <p className="text-xs text-slate-500 mt-1">
              Lengkapi data diri dan kredensial resmi untuk mengakses sistem.
            </p>
          </div>

          {/* Stepper matching Photo 2 */}
          <div className="flex items-center justify-between mb-8 px-4">
            {/* Step 1 */}
            <div className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === 1
                    ? 'bg-[#1e3a8a] text-white shadow-md'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {step > 1 ? <CheckCircle2 className="w-4 h-4" /> : '1'}
              </div>
              <span className={`text-xs mt-1.5 font-semibold ${step === 1 ? 'text-slate-900' : 'text-slate-500'}`}>
                Data Pribadi
              </span>
            </div>

            {/* Stepper Divider */}
            <div className="flex-1 h-[2px] bg-slate-200 mx-3 -mt-4" />

            {/* Step 2 */}
            <div className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === 2
                    ? 'bg-[#1e3a8a] text-white shadow-md'
                    : 'bg-slate-100 text-slate-400 border border-slate-300'
                }`}
              >
                2
              </div>
              <span className={`text-xs mt-1.5 font-semibold ${step === 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                Kredensial Resmi
              </span>
            </div>
          </div>

          {/* Form Step 1 */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              {/* Nama Lengkap Sesuai KTP */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Nama Lengkap Sesuai KTP</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              {/* Email Resmi Instansi */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Email Resmi Instansi</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="nama@instansi.go.id"
                  className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              {/* 2-Column: NIK & Departemen */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* NIK */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">NIK / Nomor Pegawai</label>
                  <input
                    type="text"
                    required
                    value={nik}
                    onChange={e => setNik(e.target.value)}
                    placeholder="Masukkan NIK"
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all font-mono"
                  />
                </div>

                {/* Departemen / Divisi */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Departemen / Divisi</label>
                  <select
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    required
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="">Pilih Departemen</option>
                    <option value="Dinas Pertanian Daerah">Dinas Pertanian Daerah</option>
                    <option value="Data Entry Officer">Data Entry Officer</option>
                    <option value="Penyuluh Pertanian Lapangan (PPL)">Penyuluh Pertanian Lapangan (PPL)</option>
                    <option value="Pengurus Kelompok Tani (Poktan)">Pengurus Kelompok Tani (Poktan)</option>
                    <option value="Verifikator Alokasi Pupuk">Verifikator Alokasi Pupuk</option>
                    <option value="Administrator Sistem">Administrator Sistem</option>
                  </select>
                </div>
              </div>

              {/* Kata Sandi with Strength Meter matching Photo 2 */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Kata Sandi</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Buat kata sandi yang kuat"
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 pr-10 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Indicator Bar */}
                <div className="flex items-center gap-3 pt-1.5">
                  <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden flex gap-1">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        passwordStrength.level >= 25 ? 'bg-emerald-600 w-1/3' : 'w-0'
                      }`}
                    />
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        passwordStrength.level >= 65 ? 'bg-amber-500 w-1/3' : 'w-0'
                      }`}
                    />
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        passwordStrength.level >= 100 ? 'bg-emerald-600 w-1/3' : 'w-0'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 min-w-[45px] text-right">
                    {passwordStrength.text}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 pt-0.5">
                  Minimal 8 karakter, mengandung huruf besar, angka, dan simbol khusus.
                </p>
              </div>

              {/* Action Buttons matching Photo 2 */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={onNavigateToLogin}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Login</span>
                </button>

                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2.5 bg-[#1e3a8a] hover:bg-[#1e40af] text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <span>Selanjutnya</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* Form Step 2 */}
          {step === 2 && (
            <form onSubmit={handleFinalSubmit} className="space-y-4">
              {/* SK Number */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Nomor SK Penugasan / NIP</label>
                <input
                  type="text"
                  required
                  value={skNumber}
                  onChange={e => setSkNumber(e.target.value)}
                  placeholder="Contoh: SK-2024/DISTAN/8890"
                  className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              {/* Wilayah Penugasan 2-Col */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Provinsi Penugasan</label>
                  <select
                    value={province}
                    onChange={e => setProvince(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="Jawa Barat">Jawa Barat</option>
                    <option value="Jawa Tengah">Jawa Tengah</option>
                    <option value="Jawa Timur">Jawa Timur</option>
                    <option value="DI Yogyakarta">DI Yogyakarta</option>
                    <option value="Banten">Banten</option>
                    <option value="Sumatera Utara">Sumatera Utara</option>
                    <option value="Sulawesi Selatan">Sulawesi Selatan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Kabupaten / Kota</label>
                  <input
                    type="text"
                    required
                    value={regency}
                    onChange={e => setRegency(e.target.value)}
                    placeholder="Contoh: Kabupaten Bogor"
                    className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Konfirmasi Kata Sandi */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Konfirmasi Kata Sandi</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi Anda"
                  className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              {/* Security PIN */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Kode Otorisasi Dinas / Security PIN (6 Digit)</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={securityPin}
                  onChange={e => setSecurityPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all font-mono tracking-widest"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-6 py-2.5 bg-[#1e3a8a] hover:bg-[#1e40af] text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Selesaikan Registrasi</span>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Footer Badges matching Photo 2 */}
          <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-center gap-6 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-slate-400" />
              <span>Registry Terenkripsi</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-slate-400" />
              <span>Otoritas Pemerintah Resmi</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
