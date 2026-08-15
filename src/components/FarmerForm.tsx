import React, { useState } from 'react'
import { sha256Base64, encryptString } from '../lib/crypto'
import { findFarmerByHashes, addFarmer } from '../lib/db'
import { toast } from 'sonner'
import {
  User,
  CreditCard,
  FileText,
  MapPin,
  Save,
  RefreshCw,
  FileSpreadsheet,
  Wheat,
  Sprout,
  Tractor
} from 'lucide-react'
import ExcelImportModal from './ExcelImportModal'

interface FarmerFormProps {
  username: string
  cryptoKey: CryptoKey
  onSaved?: () => void
}

export default function FarmerForm({ username, cryptoKey, onSaved }: FarmerFormProps) {
  const [name, setName] = useState('')
  const [ktp, setKtp] = useState('')
  const [kk, setKk] = useState('')
  const [address, setAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false)

  const cleanKtp = ktp.replace(/\D/g, '')
  const cleanKk = kk.replace(/\D/g, '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Nama lengkap petani wajib diisi.')
      return
    }

    if (cleanKtp.length !== 16) {
      toast.error('Nomor KTP harus persis 16 digit angka.')
      return
    }

    if (cleanKk.length !== 16) {
      toast.error('Nomor KK harus persis 16 digit angka.')
      return
    }

    if (!address.trim()) {
      toast.error('Alamat lengkap wajib diisi.')
      return
    }

    setLoading(true)
    try {
      const ktpHash = await sha256Base64(cleanKtp)
      const kkHash = await sha256Base64(cleanKk)

      const found = await findFarmerByHashes(ktpHash, kkHash)
      if (found) {
        toast.error('Nomor KTP atau KK ini sudah terdaftar di database! Duplikat ditolak.')
        setLoading(false)
        return
      }

      const payload = JSON.stringify({ ktp: cleanKtp, kk: cleanKk })
      const { ciphertext, iv } = await encryptString(payload, cryptoKey)

      await addFarmer({
        name: name.trim(),
        address: address.trim(),
        ktpHash,
        kkHash,
        ciphertext,
        iv,
        createdBy: username,
        createdAt: new Date().toISOString()
      })

      setName('')
      setKtp('')
      setKk('')
      setAddress('')

      toast.success(`Data petani sawah ${name.trim()} berhasil dienkripsi & disimpan!`)
      onSaved?.()
    } catch (err) {
      console.error(err)
      toast.error('Gagal menyimpan data. Pastikan kunci enkripsi aktif.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="w-full bg-emerald-950/85 backdrop-blur-xl rounded-3xl border border-emerald-700/50 p-6 shadow-2xl relative overflow-hidden">
        {/* Top sawah harvest gradient bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-emerald-500 to-green-600" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pt-1">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
              <Wheat className="w-6 h-6 animate-sway text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white leading-tight">Input Kartu Tani Sawah</h3>
              <p className="text-xs text-emerald-300/70">Manual per petani atau impor Excel Poktan</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsExcelModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-amber-500/20 to-emerald-600/30 hover:from-amber-500/30 hover:to-emerald-600/50 text-amber-300 text-xs font-bold rounded-xl border border-amber-500/40 transition-all shadow-md active:scale-95 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-amber-400" />
            <span>Import Excel Poktan (.xlsx)</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nama Lengkap Petani */}
          <div>
            <label className="block text-xs font-bold text-emerald-200 mb-1.5">
              Nama Lengkap Petani <span className="text-amber-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-500">
                <User className="w-4 h-4 text-emerald-400" />
              </div>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Contoh: Pak Supardi (Poktan Padi Subur)"
                className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-emerald-100 placeholder-emerald-600/70 outline-none transition-all"
              />
            </div>
          </div>

          {/* KTP & KK 2-Column */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* No KTP */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-emerald-200">
                  No. KTP (NIK) <span className="text-amber-400">*</span>
                </label>
                <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-semibold ${
                  cleanKtp.length === 16 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-emerald-500'
                }`}>
                  {cleanKtp.length}/16
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-500">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                </div>
                <input
                  type="text"
                  maxLength={16}
                  required
                  value={ktp}
                  onChange={e => setKtp(e.target.value)}
                  placeholder="16 Digit NIK KTP"
                  className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-emerald-100 placeholder-emerald-600/70 outline-none font-mono transition-all"
                />
              </div>
            </div>

            {/* No KK */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-emerald-200">
                  No. Kartu Keluarga (KK) <span className="text-amber-400">*</span>
                </label>
                <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-semibold ${
                  cleanKk.length === 16 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-emerald-500'
                }`}>
                  {cleanKk.length}/16
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-500">
                  <FileText className="w-4 h-4 text-emerald-400" />
                </div>
                <input
                  type="text"
                  maxLength={16}
                  required
                  value={kk}
                  onChange={e => setKk(e.target.value)}
                  placeholder="16 Digit No. KK"
                  className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-emerald-100 placeholder-emerald-600/70 outline-none font-mono transition-all"
                />
              </div>
            </div>
          </div>

          {/* Alamat Sawah / Domisili */}
          <div>
            <label className="block text-xs font-bold text-emerald-200 mb-1.5">
              Alamat Domisili & Wilayah Sawah <span className="text-amber-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 pt-3 pointer-events-none text-emerald-500">
                <MapPin className="w-4 h-4 text-emerald-400" />
              </div>
              <textarea
                rows={2}
                required
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Desa Kebonagung, RT 02/RW 04, Poktan Sawah Hijau, Kec. Demak"
                className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-emerald-100 placeholder-emerald-600/70 outline-none transition-all resize-none"
              />
            </div>
          </div>

          {/* Submit & Operator Info */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-emerald-300/80 flex items-center gap-1.5">
              <Tractor className="w-3.5 h-3.5 text-amber-400" />
              <span>Petugas Poktan:</span>
              <span className="font-bold text-amber-300 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                @{username}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-amber-500 via-emerald-600 to-green-600 hover:from-amber-400 hover:to-emerald-500 text-emerald-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-950/80 hover:shadow-amber-500/20 flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Enkripsi & Menyimpan Data Sawah...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Simpan Data Petani Sawah</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Excel Import Modal */}
      <ExcelImportModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        username={username}
        cryptoKey={cryptoKey}
        onImportComplete={() => {
          setIsExcelModalOpen(false)
          onSaved?.()
        }}
      />
    </>
  )
}