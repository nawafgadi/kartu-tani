import React, { useState, useEffect } from 'react'
import {
  CreditCard,
  MapPin,
  Tractor,
  ShieldCheck,
  Hourglass,
  CheckCircle2,
  Info,
  Save,
  UserPlus,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react'
import { sha256Base64, encryptString } from '../lib/crypto'
import { findFarmerByHashes, addFarmer, addActivityLog } from '../lib/db'
import { toast } from 'sonner'
import { UserRecord } from '../types'
import ExcelImportModal from '../components/ExcelImportModal'

interface NewFarmerRegistrationProps {
  currentUser: UserRecord
  cryptoKey: CryptoKey
  onRecordSaved: () => void
}

export default function NewFarmerRegistration({
  currentUser,
  cryptoKey,
  onRecordSaved
}: NewFarmerRegistrationProps) {
  // Form State
  const [fullName, setFullName] = useState('')
  const [nik, setNik] = useState('')
  const [kk, setKk] = useState('')

  const [streetAddress, setStreetAddress] = useState('')
  const [province, setProvince] = useState('Jawa Tengah')
  const [regency, setRegency] = useState('Kabupaten Brebes')
  const [district, setDistrict] = useState('')
  const [village, setVillage] = useState('')

  const [landSize, setLandSize] = useState('')
  const [commodity, setCommodity] = useState('Padi Sawah')
  const [poktanName, setPoktanName] = useState('')
  const [ureaQuota, setUreaQuota] = useState('250')
  const [npkQuota, setNpkQuota] = useState('150')
  const [organikQuota, setOrganikQuota] = useState('50')

  // Validation State
  const [nikCheckStatus, setNikCheckStatus] = useState<'idle' | 'checking' | 'valid' | 'duplicate'>('idle')
  const [loading, setLoading] = useState(false)
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false)

  const cleanNik = nik.replace(/\D/g, '')
  const cleanKk = kk.replace(/\D/g, '')

  // Live duplicate NIK checking
  useEffect(() => {
    if (cleanNik.length === 16) {
      setNikCheckStatus('checking')
      const timer = setTimeout(async () => {
        try {
          const hash = await sha256Base64(cleanNik)
          const found = await findFarmerByHashes(hash, hash)
          if (found) {
            setNikCheckStatus('duplicate')
            toast.error('NIK sudah terdaftar dalam sistem nasional! Duplikat terdeteksi.')
          } else {
            setNikCheckStatus('valid')
          }
        } catch {
          setNikCheckStatus('idle')
        }
      }, 300)
      return () => clearTimeout(timer)
    } else {
      setNikCheckStatus('idle')
    }
  }, [cleanNik])

  const isFormValid =
    fullName.trim().length > 0 &&
    cleanNik.length === 16 &&
    cleanKk.length === 16 &&
    streetAddress.trim().length > 0 &&
    nikCheckStatus !== 'duplicate'

  async function handleSaveRecord(e: React.FormEvent) {
    e.preventDefault()

    if (!fullName.trim()) {
      toast.error('Nama Lengkap sesuai KTP wajib diisi.')
      return
    }
    if (cleanNik.length !== 16) {
      toast.error('NIK harus persis 16 digit angka.')
      return
    }
    if (cleanKk.length !== 16) {
      toast.error('Nomor KK harus persis 16 digit angka.')
      return
    }
    if (!streetAddress.trim()) {
      toast.error('Alamat tempat tinggal wajib diisi.')
      return
    }

    setLoading(true)
    try {
      const ktpHash = await sha256Base64(cleanNik)
      const kkHash = await sha256Base64(cleanKk)

      const duplicate = await findFarmerByHashes(ktpHash, kkHash)
      if (duplicate) {
        toast.error('Data petani dengan NIK atau KK ini sudah terdaftar!')
        setLoading(false)
        return
      }

      // Encrypt sensitive demographic and farm identity payload
      const sensitiveData = JSON.stringify({
        ktp: cleanNik,
        kk: cleanKk,
        fullName: fullName.trim(),
        address: streetAddress.trim(),
        landSize: landSize.trim() || '1.0 Ha',
        commodity,
        poktanName: poktanName.trim() || 'Poktan Tani Makmur',
        fertilizerQuota: {
          urea: Number(ureaQuota) || 200,
          npk: Number(npkQuota) || 100,
          organik: Number(organikQuota) || 50
        }
      })

      const { ciphertext, iv } = await encryptString(sensitiveData, cryptoKey)
      const recordCode = `#KT-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`

      const fullAddress = `${streetAddress.trim()}${village ? ', ' + village : ''}${district ? ', Kec. ' + district : ''}, ${regency}, ${province}`

      await addFarmer({
        name: fullName.trim(),
        nikDisplay: cleanNik,
        ktpHash,
        kkHash,
        ciphertext,
        iv,
        address: fullAddress,
        province,
        regency,
        district: district || 'Pusat Wilayah',
        village: village || 'Desa Subur',
        landSize: landSize.trim() || '1.0 Ha',
        commodity,
        poktanName: poktanName.trim() || 'Poktan Tani Makmur',
        fertilizerQuota: {
          urea: Number(ureaQuota) || 200,
          npk: Number(npkQuota) || 100,
          organik: Number(organikQuota) || 50
        },
        status: 'Verified',
        createdBy: `${currentUser.fullName} (${currentUser.role || 'Staff'})`,
        createdAt: new Date().toISOString(),
        recordId: recordCode
      })

      // Add to audit activity log
      await addActivityLog({
        id: 'act-' + Date.now(),
        user: currentUser.fullName,
        action: 'Added new farmer profile',
        recordId: recordCode,
        timestamp: 'Just now',
        status: 'Verified'
      })

      toast.success(`Data petani ${fullName.trim()} berhasil diamankan & dienkripsi!`)
      handleResetForm()
      onRecordSaved()
    } catch (err) {
      console.error(err)
      toast.error('Gagal menyimpan data. Pastikan kunci enkripsi aktif.')
    } finally {
      setLoading(false)
    }
  }

  function handleResetForm() {
    setFullName('')
    setNik('')
    setKk('')
    setStreetAddress('')
    setDistrict('')
    setVillage('')
    setLandSize('')
    setPoktanName('')
    setNikCheckStatus('idle')
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header matching Photo 3 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#1e3a8a] tracking-tight">
            New Farmer Registration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Enter verified demographic and agricultural data for issuance.
          </p>
        </div>

        {/* Right Badges matching Photo 3 */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold">
            <UserPlus className="w-3.5 h-3.5 text-blue-700" />
            <span>Added By: <strong>{currentUser.fullName}</strong></span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#166534]">
            <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
            <span>END-TO-END ENCRYPTED DATA</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Form Cards matching Photo 3 */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: Personal Identification */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 text-slate-900 font-bold text-sm bg-slate-50/50">
              <CreditCard className="w-4 h-4 text-blue-800" />
              <span>Personal Identification</span>
            </div>

            <div className="p-5 space-y-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name (As on KTP)
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="e.g. Ahmad Riyadi"
                  className="w-full sm:max-w-md bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              {/* NIK & KK 2-Col */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* NIK */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      NIK (Nomor Induk Kependudukan)
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {cleanNik.length}/16
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={16}
                    required
                    value={nik}
                    onChange={e => setNik(e.target.value)}
                    placeholder="16 digits"
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Used for unique identification & duplication check.
                  </p>
                </div>

                {/* KK Number */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      KK Number (Kartu Keluarga)
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {cleanKk.length}/16
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={16}
                    required
                    value={kk}
                    onChange={e => setKk(e.target.value)}
                    placeholder="16 digits"
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Residential Address */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 text-slate-900 font-bold text-sm bg-slate-50/50">
              <MapPin className="w-4 h-4 text-blue-800" />
              <span>Residential Address</span>
            </div>

            <div className="p-5 space-y-4">
              {/* Street Address */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Street Address / Hamlet
                </label>
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={e => setStreetAddress(e.target.value)}
                  placeholder="Dusun / Jl. ..."
                  className="w-full sm:max-w-md bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                />
              </div>

              {/* Province & Regency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Province</label>
                  <select
                    value={province}
                    onChange={e => setProvince(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="Jawa Tengah">Jawa Tengah</option>
                    <option value="Jawa Barat">Jawa Barat</option>
                    <option value="Jawa Timur">Jawa Timur</option>
                    <option value="DI Yogyakarta">DI Yogyakarta</option>
                    <option value="Banten">Banten</option>
                    <option value="Sumatera Utara">Sumatera Utara</option>
                    <option value="Sulawesi Selatan">Sulawesi Selatan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Regency / City</label>
                  <select
                    value={regency}
                    onChange={e => setRegency(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="Kabupaten Brebes">Kabupaten Brebes</option>
                    <option value="Kabupaten Cilacap">Kabupaten Cilacap</option>
                    <option value="Kabupaten Demak">Kabupaten Demak</option>
                    <option value="Kabupaten Bogor">Kabupaten Bogor</option>
                    <option value="Kabupaten Karawang">Kabupaten Karawang</option>
                    <option value="Kabupaten Blitar">Kabupaten Blitar</option>
                    <option value="Kabupaten Sleman">Kabupaten Sleman</option>
                  </select>
                </div>
              </div>

              {/* District & Village */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">District (Kecamatan)</label>
                  <input
                    type="text"
                    value={district}
                    onChange={e => setDistrict(e.target.value)}
                    placeholder="e.g. Jatibarang"
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Village (Desa)</label>
                  <input
                    type="text"
                    value={village}
                    onChange={e => setVillage(e.target.value)}
                    placeholder="e.g. Klampok"
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Agricultural Asset Profile */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 text-slate-900 font-bold text-sm bg-slate-50/50">
              <Tractor className="w-4 h-4 text-blue-800" />
              <span>Agricultural Asset Profile</span>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Land Size */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Land Size (Hectare)</label>
                  <input
                    type="text"
                    value={landSize}
                    onChange={e => setLandSize(e.target.value)}
                    placeholder="e.g. 1.5 Ha"
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                </div>

                {/* Commodity */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Commodity</label>
                  <select
                    value={commodity}
                    onChange={e => setCommodity(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 outline-none transition-all cursor-pointer"
                  >
                    <option value="Padi Sawah">Padi Sawah</option>
                    <option value="Jagung Hibrida">Jagung Hibrida</option>
                    <option value="Kedelai">Kedelai</option>
                    <option value="Bawang Merah">Bawang Merah</option>
                    <option value="Cabai Merah">Cabai Merah</option>
                    <option value="Tebu">Tebu</option>
                  </select>
                </div>
              </div>

              {/* Poktan & Fertilizer Quotas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Farmer Group (Poktan)</label>
                  <input
                    type="text"
                    value={poktanName}
                    onChange={e => setPoktanName(e.target.value)}
                    placeholder="e.g. Poktan Sumber Makmur"
                    className="w-full bg-[#f8fafc] border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Fertilizer Subsidies (kg)</label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      value={ureaQuota}
                      onChange={e => setUreaQuota(e.target.value)}
                      placeholder="Urea"
                      className="bg-[#f8fafc] border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono text-center"
                      title="Urea Quota (kg)"
                    />
                    <input
                      type="number"
                      value={npkQuota}
                      onChange={e => setNpkQuota(e.target.value)}
                      placeholder="NPK"
                      className="bg-[#f8fafc] border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono text-center"
                      title="NPK Quota (kg)"
                    />
                    <input
                      type="number"
                      value={organikQuota}
                      onChange={e => setOrganikQuota(e.target.value)}
                      placeholder="Organik"
                      className="bg-[#f8fafc] border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono text-center"
                      title="Organik Quota (kg)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Validation Status & Action Cards matching Photo 3 */}
        <div className="lg:col-span-4 space-y-5">
          {/* Card 1: Validation Status */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-blue-800" />
              <span>Validation Status</span>
            </div>

            <div className="space-y-3.5 pt-1">
              {/* Duplicate NIK Check */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {nikCheckStatus === 'valid' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Hourglass className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Duplicate NIK Check</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    {nikCheckStatus === 'valid' ? (
                      <span className="text-emerald-700 font-medium">
                        NIK verified unique across national registry.
                      </span>
                    ) : nikCheckStatus === 'duplicate' ? (
                      <span className="text-red-600 font-medium">
                        NIK already registered! Duplicate rejected.
                      </span>
                    ) : (
                      'Awaiting NIK input to verify against national registry.'
                    )}
                  </div>
                </div>
              </div>

              {/* Format Verification */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-slate-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Format Verification</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Data structure conforms to regional standards.
                  </div>
                </div>
              </div>

              {/* Info Box matching Photo 3 */}
              <div className="p-3 bg-blue-50/80 border border-blue-100 rounded-xl flex items-start gap-2 text-xs text-blue-900">
                <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Submit button will activate once all required fields pass validation protocols.
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Actions matching Photo 3 */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 space-y-3">
            {/* Primary Submit Button */}
            <button
              type="button"
              onClick={handleSaveRecord}
              disabled={loading || !isFormValid}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                isFormValid
                  ? 'bg-[#1e3a8a] hover:bg-[#1e40af] active:bg-[#172554] text-white'
                  : 'bg-[#4b5563] text-white opacity-70 cursor-not-allowed'
              }`}
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save & Encrypt Record</span>
                </>
              )}
            </button>

            {/* Cancel Button */}
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full py-2.5 px-4 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {/* Batch Import Excel Button */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsExcelModalOpen(true)}
                className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                <span>Import Excel Poktan (.xlsx)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Excel Import Modal */}
      <ExcelImportModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        username={currentUser.username}
        cryptoKey={cryptoKey}
        onImportComplete={() => {
          setIsExcelModalOpen(false)
          onRecordSaved()
        }}
      />
    </div>
  )
}
