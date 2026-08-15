import React, { useState } from 'react'
import { X, Smartphone, ShieldCheck, Copy, Check, QrCode } from 'lucide-react'
import { UserRecord } from '../types'
import { toast } from 'sonner'

interface TwoFactorModalProps {
  isOpen: boolean
  onClose: () => void
  user: UserRecord
}

export default function TwoFactorModal({ isOpen, onClose, user }: TwoFactorModalProps) {
  const [totpCode, setTotpCode] = useState('')
  const [copiedSecret, setCopiedSecret] = useState(false)
  const secretKey = 'KARTU-TANI-SEC-7789-9921-ABCD'

  if (!isOpen) return null

  function handleCopySecret() {
    navigator.clipboard.writeText(secretKey)
    setCopiedSecret(true)
    toast.success('Kode rahasia 2FA disalin!')
    setTimeout(() => setCopiedSecret(false), 2000)
  }

  function handleVerifyTOTP(e: React.FormEvent) {
    e.preventDefault()
    if (totpCode.length !== 6) {
      toast.error('Masukkan 6 digit kode dari aplikasi Authenticator.')
      return
    }
    toast.success('Two-Factor Authentication (2FA) berhasil diverifikasi dan aktif!')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Konfigurasi 2FA Authenticator</h3>
              <p className="text-[11px] text-slate-500">Google Authenticator / Microsoft Authenticator</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleVerifyTOTP} className="p-6 space-y-4 text-xs">
          {/* Step 1: Scan QR */}
          <div className="p-4 bg-[#f8fafc] border border-slate-200 rounded-xl flex flex-col items-center text-center space-y-3">
            <div className="w-36 h-36 bg-white p-2 rounded-xl border border-slate-300 shadow-xs flex items-center justify-center">
              {/* Simulated QR Code */}
              <div className="w-full h-full bg-slate-900 rounded-lg p-2 flex flex-col justify-between text-white font-mono text-[8px] select-none">
                <div className="flex justify-between">
                  <div className="w-6 h-6 border-2 border-white bg-white/20" />
                  <div className="w-6 h-6 border-2 border-white bg-white/20" />
                </div>
                <div className="text-center font-bold tracking-widest text-[9px] text-emerald-400">
                  KARTU TANI
                </div>
                <div className="flex justify-between">
                  <div className="w-6 h-6 border-2 border-white bg-white/20" />
                  <div className="w-6 h-6 border-2 border-white bg-white/20" />
                </div>
              </div>
            </div>
            <p className="text-slate-600 text-[11px]">
              Pindai QR code ini menggunakan aplikasi Authenticator pada ponsel Anda.
            </p>
          </div>

          {/* Secret Key Box */}
          <div className="space-y-1">
            <label className="block text-slate-600 font-semibold text-[11px]">Atau masukkan kunci rahasia manual:</label>
            <div className="flex items-center gap-2 p-2.5 bg-[#f8fafc] border border-slate-200 rounded-lg font-mono text-slate-800">
              <span className="flex-1 select-all">{secretKey}</span>
              <button
                type="button"
                onClick={handleCopySecret}
                className="p-1 text-slate-400 hover:text-blue-800"
              >
                {copiedSecret ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Verification Code input */}
          <div className="space-y-1 pt-1">
            <label className="block text-slate-700 font-bold text-xs">
              Masukkan 6 Digit Kode Verifikasi:
            </label>
            <input
              type="text"
              maxLength={6}
              required
              value={totpCode}
              onChange={e => setTotpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full text-center tracking-[0.4em] font-mono font-bold text-lg bg-[#f8fafc] border border-slate-300 focus:border-blue-600 rounded-xl py-2 outline-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#1e3a8a] hover:bg-[#1e40af] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              Verifikasi & Aktifkan
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
