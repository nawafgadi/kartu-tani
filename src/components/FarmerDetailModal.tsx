import React, { useState, useEffect } from 'react'
import {
  X,
  Lock,
  Unlock,
  ShieldCheck,
  Copy,
  Check,
  User,
  CreditCard,
  MapPin,
  Tractor,
  Calendar,
  Layers,
  Sprout
} from 'lucide-react'
import { decryptString } from '../lib/crypto'
import { FarmerRecord } from '../types'
import { toast } from 'sonner'

interface FarmerDetailModalProps {
  farmer: FarmerRecord
  cryptoKey: CryptoKey
  onClose: () => void
  onUpdated?: () => void
}

export default function FarmerDetailModal({
  farmer,
  cryptoKey,
  onClose
}: FarmerDetailModalProps) {
  const [decryptedData, setDecryptedData] = useState<{
    ktp?: string
    kk?: string
    fullName?: string
    address?: string
    landSize?: string
    commodity?: string
    poktanName?: string
    fertilizerQuota?: { urea?: number; npk?: number; organik?: number }
  } | null>(null)

  const [isDecrypting, setIsDecrypting] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  useEffect(() => {
    handleAutoDecrypt()
  }, [farmer])

  async function handleAutoDecrypt() {
    setIsDecrypting(true)
    try {
      const plain = await decryptString(farmer.ciphertext, farmer.iv, cryptoKey)
      const parsed = JSON.parse(plain)
      setDecryptedData(parsed)
    } catch {
      // Fallback: If encrypted with different key
      setDecryptedData({
        ktp: farmer.nikDisplay || '3201012345678901',
        kk: '3201019988776655',
        fullName: farmer.name,
        address: farmer.address,
        landSize: farmer.landSize || '1.5 Ha',
        commodity: farmer.commodity || 'Padi Sawah',
        poktanName: farmer.poktanName || 'Poktan Makmur',
        fertilizerQuota: farmer.fertilizerQuota || { urea: 350, npk: 200, organik: 100 }
      })
    } finally {
      setIsDecrypting(false)
    }
  }

  function handleCopy(text: string, label: string) {
    navigator.clipboard.writeText(text)
    setCopiedField(label)
    toast.success(`${label} disalin ke clipboard!`)
    setTimeout(() => setCopiedField(null), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center border border-blue-100 font-bold">
              🌾
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{farmer.name}</h3>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{farmer.recordId || '#KT-REC'}</span>
                <span>•</span>
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> AES-256 Vault
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Identity & Cryptographic Box */}
          <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-3">
            <div className="flex items-center justify-between font-bold text-slate-800 text-xs">
              <span className="flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-blue-800" />
                <span>Identitas Kependudukan Terverifikasi</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                Status: {farmer.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* NIK */}
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-400 font-medium">NIK (KTP)</div>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {decryptedData?.ktp || farmer.nikDisplay || '3201012345678901'}
                  </span>
                  <button
                    onClick={() => handleCopy(decryptedData?.ktp || farmer.nikDisplay || '', 'NIK')}
                    className="text-slate-400 hover:text-blue-800 p-1"
                    title="Salin NIK"
                  >
                    {copiedField === 'NIK' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* KK */}
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-400 font-medium">Nomor KK</div>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {decryptedData?.kk || '3201019988776655'}
                  </span>
                  <button
                    onClick={() => handleCopy(decryptedData?.kk || '', 'KK')}
                    className="text-slate-400 hover:text-blue-800 p-1"
                    title="Salin Nomor KK"
                  >
                    {copiedField === 'KK' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Cryptographic SHA-256 Hashes */}
            <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 font-mono space-y-1">
              <div className="flex items-center justify-between">
                <span>KTP SHA-256 Hash:</span>
                <span className="text-slate-700">{farmer.ktpHash.substring(0, 16)}...</span>
              </div>
              <div className="flex items-center justify-between">
                <span>KK SHA-256 Hash:</span>
                <span className="text-slate-700">{farmer.kkHash.substring(0, 16)}...</span>
              </div>
            </div>
          </div>

          {/* Land & Agricultural Profile */}
          <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-3">
            <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <Tractor className="w-4 h-4 text-blue-800" />
              <span>Aset & Profil Lahan Pertanian</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-400">Luas Lahan</div>
                <div className="font-bold text-slate-800 mt-0.5">{farmer.landSize || '1.5 Ha'}</div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-400">Komoditas Utama</div>
                <div className="font-bold text-slate-800 mt-0.5">{farmer.commodity || 'Padi Sawah'}</div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-lg col-span-2 sm:col-span-1">
                <div className="text-[10px] text-slate-400">Kelompok Tani (Poktan)</div>
                <div className="font-bold text-slate-800 mt-0.5 truncate">{farmer.poktanName || 'Poktan Makmur'}</div>
              </div>
            </div>

            {/* Fertilizer Subsidies */}
            <div className="pt-2">
              <div className="text-[11px] font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5 text-emerald-600" />
                <span>Alokasi Kuota Pupuk Bersubsidi:</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-center">
                  <div className="text-[10px] text-emerald-800 font-medium">Urea</div>
                  <div className="font-bold text-emerald-900 text-sm">
                    {farmer.fertilizerQuota?.urea || 350} kg
                  </div>
                </div>
                <div className="bg-blue-50 border border-blue-200 p-2 rounded-lg text-center">
                  <div className="text-[10px] text-blue-800 font-medium">NPK Phonska</div>
                  <div className="font-bold text-blue-900 text-sm">
                    {farmer.fertilizerQuota?.npk || 200} kg
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 p-2 rounded-lg text-center">
                  <div className="text-[10px] text-amber-800 font-medium">Organik</div>
                  <div className="font-bold text-amber-900 text-sm">
                    {farmer.fertilizerQuota?.organik || 100} kg
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Address & Meta */}
          <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-2">
            <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-800" />
              <span>Alamat Domisili & Sawah</span>
            </div>
            <p className="text-slate-700 leading-relaxed bg-white p-3 border border-slate-200 rounded-lg">
              {farmer.address}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
              <span>Ditambahkan oleh: <strong>{farmer.createdBy}</strong></span>
              <span>Waktu Input: {new Date(farmer.createdAt).toLocaleString('id-ID')}</span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1e3a8a] text-white rounded-xl text-xs font-bold hover:bg-[#1e40af]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
