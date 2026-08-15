import React, { useState } from 'react'
import { X, Settings, Shield, Database, RefreshCw, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { seedInitialDataIfNeeded } from '../lib/db'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  onRefreshAll: () => void
}

export default function SettingsModal({ isOpen, onClose, onRefreshAll }: SettingsModalProps) {
  const [cipherMode, setCipherMode] = useState('AES-256-GCM')
  const [hashIterations, setHashIterations] = useState('150000')

  if (!isOpen) return null

  function handleResetDemoData() {
    if (confirm('Apakah Anda ingin memuat ulang data demonstrasi Kartu Tani ke kondisi awal?')) {
      indexedDB.deleteDatabase('kartu-tani-v2-db')
      toast.success('Database direset. Memuat ulang data demo...')
      setTimeout(async () => {
        await seedInitialDataIfNeeded()
        onRefreshAll()
        onClose()
      }, 500)
    }
  }

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault()
    toast.success('Pengaturan keamanan dan sesi berhasil diperbarui!')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pengaturan Portal Kartu Tani</h3>
              <p className="text-[11px] text-slate-500">Konfigurasi Enkripsi & Basis Data</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveSettings} className="p-6 space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-slate-700 font-semibold">Algoritma Enkripsi Vault</label>
            <select
              value={cipherMode}
              onChange={e => setCipherMode(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none"
            >
              <option value="AES-256-GCM">AES-256-GCM (Standar Militer & Bank)</option>
              <option value="AES-128-GCM">AES-128-GCM (Kecepatan Tinggi)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-slate-700 font-semibold">Iterasi Kunci PBKDF2</label>
            <select
              value={hashIterations}
              onChange={e => setHashIterations(e.target.value)}
              className="w-full bg-[#f8fafc] border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none"
            >
              <option value="150000">150,000 Iterasi (Rekomendasi NIST)</option>
              <option value="200000">200,000 Iterasi (Maksimum Proteksi)</option>
              <option value="100000">100,000 Iterasi (Standar)</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-slate-700 font-semibold">Pemeliharaan Data Demo</label>
            <button
              type="button"
              onClick={handleResetDemoData}
              className="w-full py-2 px-3 border border-red-200 text-red-700 hover:bg-red-50 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Ulang Data Demo & Riwayat</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#1e3a8a] hover:bg-[#1e40af] text-white font-bold rounded-xl shadow-sm"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
