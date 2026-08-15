import React, { useEffect, useState, useMemo } from 'react'
import * as XLSX from 'xlsx'
import { getAllFarmers } from '../lib/db'
import { decryptString } from '../lib/crypto'
import { toast } from 'sonner'
import {
  Search,
  Grid,
  List as ListIcon,
  Download,
  Lock,
  Unlock,
  Copy,
  Calendar,
  RefreshCw,
  FileSpreadsheet,
  Wheat,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react'

interface Farmer {
  id?: number
  name: string
  address: string
  ktpHash: string
  kkHash: string
  ciphertext: string
  iv: string
  createdBy: string
  createdAt: string
}

interface Props {
  username: string
  cryptoKey: CryptoKey
}

export default function FarmerList({ username, cryptoKey }: Props) {
  const [items, setItems] = useState<Farmer[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [revealMap, setRevealMap] = useState<Record<number | string, { ktp?: string; kk?: string }>>({})

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState<number>(20)

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reset page when search or pageSize changes
  useEffect(() => {
    setCurrentPage(1)
  }, [search, pageSize])

  async function load() {
    setLoading(true)
    try {
      const all = await getAllFarmers()
      setItems((all as Farmer[]).reverse()) // Newest first
    } catch (err) {
      console.error(err)
      toast.error('Gagal memuat data dari IndexedDB.')
    } finally {
      setLoading(false)
    }
  }

  function maskHash(v: string) {
    if (!v) return '••••'
    return '•••• ' + v.slice(-4)
  }

  async function handleReveal(item: Farmer) {
    if (item.createdBy !== username) {
      toast.error(`Hanya operator pembuat data (@${item.createdBy}) yang dapat mendeskripsi file ini.`)
      return
    }
    const itemKey = item.id ?? item.createdAt
    if (revealMap[itemKey]) {
      setRevealMap(prev => {
        const next = { ...prev }
        delete next[itemKey]
        return next
      })
      toast.info('Data disembunyikan kembali.')
      return
    }

    try {
      const plain = await decryptString(item.ciphertext, item.iv, cryptoKey)
      const parsed = JSON.parse(plain)
      setRevealMap(prev => ({ ...prev, [itemKey]: parsed }))
      toast.success('Data KTP & KK petani berhasil didekripsi!')
    } catch (err) {
      console.error(err)
      toast.error('Gagal mendekripsi. Pastikan Anda login dengan kunci yang sesuai.')
    }
  }

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text)
    toast.success(`${label} berhasil disalin!`)
  }

  function exportJSON() {
    if (items.length === 0) {
      toast.error('Tidak ada data untuk diexport.')
      return
    }
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(items, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `kartu-tani-backup-${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
    toast.success('File JSON terenkripsi berhasil diunduh!')
  }

  function exportExcel() {
    if (items.length === 0) {
      toast.error('Tidak ada data untuk diexport.')
      return
    }

    const exportRows = items.map((item, index) => {
      const itemKey = item.id ?? item.createdAt
      const revealed = revealMap[itemKey]
      return {
        'No': index + 1,
        'Nama Petani Sawah': item.name,
        'No. KTP (NIK)': revealed?.ktp ? revealed.ktp : `Terenkripsi (${maskHash(item.ktpHash)})`,
        'No. KK': revealed?.kk ? revealed.kk : `Terenkripsi (${maskHash(item.kkHash)})`,
        'Alamat Domisili & Sawah': item.address,
        'Operator Poktan': item.createdBy,
        'Tanggal Input': new Date(item.createdAt).toLocaleString('id-ID')
      }
    })

    const worksheet = XLSX.utils.json_to_sheet(exportRows)
    worksheet['!cols'] = [{ wch: 5 }, { wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 45 }, { wch: 15 }, { wch: 20 }]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Kartu Tani Sawah')

    XLSX.writeFile(workbook, `Kartu_Tani_Sawah_Export_${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success('File Excel Kartu Tani berhasil diunduh!')
  }

  // Memoized search filtering for instant response with 5000+ items
  const filteredItems = useMemo(() => {
    if (!search.trim()) return items
    const q = search.toLowerCase()
    return items.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.createdBy.toLowerCase().includes(q)
    )
  }, [items, search])

  // Pagination metrics
  const totalItems = filteredItems.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const validPage = Math.min(Math.max(1, currentPage), totalPages)

  // Paginated slice for fast rendering (renders only 20-50 elements instead of 5,000)
  const paginatedItems = useMemo(() => {
    const start = (validPage - 1) * pageSize
    return filteredItems.slice(start, start + pageSize)
  }, [filteredItems, validPage, pageSize])

  const startIndex = (validPage - 1) * pageSize + 1
  const endIndex = Math.min(validPage * pageSize, totalItems)

  return (
    <div className="w-full bg-emerald-950/85 backdrop-blur-xl rounded-3xl border border-emerald-700/50 p-6 shadow-2xl relative overflow-hidden">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Wheat className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-black text-white">Daftar Kartu Tani Sawah</h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
              {totalItems.toLocaleString('id-ID')} Petani
            </span>
          </div>
          <p className="text-xs text-emerald-300/70 mt-0.5">Tersimpan aman di vault lokal IndexedDB Poktan</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Export Excel Button */}
          <button
            onClick={exportExcel}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500/20 to-emerald-600/30 hover:from-amber-500/30 hover:to-emerald-600/40 text-amber-300 text-xs font-bold rounded-xl border border-amber-500/40 transition-colors shadow-sm"
            title="Export data ke File Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Export Excel</span>
          </button>

          {/* Export JSON Button */}
          <button
            onClick={exportJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 text-xs font-semibold rounded-xl border border-emerald-700/60 transition-colors"
            title="Unduh Backup Terenkripsi (JSON)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          {/* View Toggle */}
          <div className="flex bg-emerald-950 p-1 rounded-xl border border-emerald-800">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-emerald-400/60 hover:text-emerald-200'
              }`}
              title="Tampilan Grid"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'table' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-emerald-400/60 hover:text-emerald-200'
              }`}
              title="Tampilan Tabel"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar & Page Size Selector */}
      <div className="flex flex-col sm:flex-row items-center gap-3 mb-5">
        <div className="relative flex-1 w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-500">
            <Search className="w-4 h-4 text-emerald-400" />
          </div>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari nama petani sawah, domisili, atau petugas Poktan..."
            className="w-full bg-emerald-950/90 border border-emerald-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl pl-10 pr-10 py-2.5 text-xs text-emerald-100 placeholder-emerald-600/70 outline-none transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-amber-400 hover:text-amber-300 font-bold"
            >
              Bersihkan
            </button>
          )}
        </div>

        {/* Page size dropdown */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto text-xs text-emerald-300/80 font-semibold">
          <span>Tampilkan:</span>
          <select
            value={pageSize}
            onChange={e => setPageSize(Number(e.target.value))}
            className="bg-emerald-950 border border-emerald-700 rounded-xl px-2.5 py-2 text-xs text-amber-300 font-bold outline-none cursor-pointer focus:border-amber-400"
          >
            <option value={10}>10 per hal</option>
            <option value={20}>20 per hal</option>
            <option value={50}>50 per hal</option>
            <option value={100}>100 per hal</option>
            <option value={250}>250 per hal</option>
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center text-emerald-400 gap-2">
          <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
          <span className="text-xs font-semibold">Memuat data petani sawah...</span>
        </div>
      ) : null}

      {/* Grid View */}
      {!loading && viewMode === 'grid' && totalItems > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paginatedItems.map(item => {
            const itemKey = item.id ?? item.createdAt
            const revealed = revealMap[itemKey]
            const isCreator = item.createdBy === username

            return (
              <div
                key={itemKey}
                className={`p-4.5 rounded-2xl border transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${
                  revealed
                    ? 'bg-emerald-900/90 border-amber-400/60 shadow-xl shadow-emerald-950/80'
                    : 'bg-emerald-950/70 border-emerald-800/80 hover:border-emerald-600/70'
                }`}
              >
                <div>
                  {/* Top Bar: Name & Creator Badge */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-bold shrink-0 border border-amber-500/30">
                        🌾
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-white leading-tight">{item.name}</h4>
                        <p className="text-xs text-emerald-300/70 mt-0.5 line-clamp-1">{item.address}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                        isCreator
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-900/80 text-emerald-300/70 border-emerald-700'
                      }`}
                    >
                      @{item.createdBy}
                    </span>
                  </div>

                  {/* KTP & KK Details Box */}
                  <div className="my-3 p-3 rounded-xl bg-emerald-950/90 border border-emerald-800/80 space-y-2 text-xs font-mono">
                    {/* KTP */}
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-400/70 text-[11px] font-semibold">NIK KTP:</span>
                      {revealed?.ktp ? (
                        <div className="flex items-center gap-1.5 text-amber-300 font-black">
                          <span>{revealed.ktp}</span>
                          <button
                            onClick={() => copyText(revealed.ktp!, 'KTP')}
                            className="p-1 text-emerald-400 hover:text-white"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-emerald-300/80 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-amber-400" />
                          {maskHash(item.ktpHash)}
                        </span>
                      )}
                    </div>

                    {/* KK */}
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-400/70 text-[11px] font-semibold">NO KK:</span>
                      {revealed?.kk ? (
                        <div className="flex items-center gap-1.5 text-amber-300 font-black">
                          <span>{revealed.kk}</span>
                          <button
                            onClick={() => copyText(revealed.kk!, 'KK')}
                            className="p-1 text-emerald-400 hover:text-white"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-emerald-300/80 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-amber-400" />
                          {maskHash(item.kkHash)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-2 border-t border-emerald-800/60 flex items-center justify-between text-[11px] text-emerald-300/70">
                  <div className="flex items-center gap-1 font-semibold">
                    <Calendar className="w-3 h-3 text-amber-400" />
                    <span>{new Date(item.createdAt).toLocaleDateString('id-ID')}</span>
                  </div>

                  <button
                    onClick={() => handleReveal(item)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                      revealed
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                        : isCreator
                        ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 hover:bg-emerald-600/50'
                        : 'bg-emerald-950 text-emerald-600 border border-emerald-900 cursor-not-allowed opacity-50'
                    }`}
                  >
                    {revealed ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Sembunyikan</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Dekripsi Data</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Table View */}
      {!loading && viewMode === 'table' && totalItems > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-emerald-800/80">
          <table className="w-full text-left text-xs">
            <thead className="bg-emerald-950 text-emerald-300 uppercase font-mono text-[10px] tracking-wider border-b border-emerald-800">
              <tr>
                <th className="p-3">Nama Petani</th>
                <th className="p-3">Alamat Sawah</th>
                <th className="p-3">Status Dokumen</th>
                <th className="p-3">Petugas Poktan</th>
                <th className="p-3">Tanggal</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-800/60 bg-emerald-950/40">
              {paginatedItems.map(item => {
                const itemKey = item.id ?? item.createdAt
                const revealed = revealMap[itemKey]
                const isCreator = item.createdBy === username

                return (
                  <tr key={itemKey} className="hover:bg-emerald-900/40 transition-colors">
                    <td className="p-3 font-bold text-white whitespace-nowrap flex items-center gap-1.5">
                      <span>🌾</span> {item.name}
                    </td>
                    <td className="p-3 text-emerald-200/80 max-w-[200px] truncate">{item.address}</td>
                    <td className="p-3 font-mono">
                      {revealed ? (
                        <div className="text-amber-300 font-bold">
                          KTP: {revealed.ktp} | KK: {revealed.kk}
                        </div>
                      ) : (
                        <div className="text-emerald-300/70 flex items-center gap-1">
                          <Lock className="w-3 h-3 text-amber-400" />
                          <span>Terenkripsi AES-256</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-900 text-amber-300 border border-emerald-700 font-semibold">
                        @{item.createdBy}
                      </span>
                    </td>
                    <td className="p-3 text-emerald-400/70 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleReveal(item)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          revealed
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : isCreator
                            ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 hover:bg-emerald-600/50'
                            : 'bg-emerald-950 text-emerald-600 border border-emerald-900 cursor-not-allowed opacity-50'
                        }`}
                      >
                        {revealed ? 'Sembunyikan' : 'Dekripsi'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls Bar */}
      {!loading && totalItems > 0 && (
        <div className="mt-6 pt-4 border-t border-emerald-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          {/* Summary count text */}
          <div className="text-emerald-300/80 font-medium text-center sm:text-left">
            Menampilkan <span className="font-bold text-amber-300">{startIndex.toLocaleString('id-ID')}</span> -{' '}
            <span className="font-bold text-amber-300">{endIndex.toLocaleString('id-ID')}</span> dari{' '}
            <span className="font-bold text-emerald-100">{totalItems.toLocaleString('id-ID')}</span> data petani
          </div>

          {/* Page buttons */}
          <div className="flex items-center gap-1.5">
            {/* First Page */}
            <button
              onClick={() => setCurrentPage(1)}
              disabled={validPage === 1}
              className="p-1.5 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Halaman Pertama"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            {/* Previous Page */}
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={validPage === 1}
              className="p-1.5 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Current Page info badge */}
            <span className="px-3 py-1.5 bg-emerald-900/80 border border-emerald-700 rounded-lg text-emerald-100 font-bold font-mono">
              Halaman {validPage} dari {totalPages}
            </span>

            {/* Next Page */}
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={validPage === totalPages}
              className="p-1.5 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Halaman Selanjutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Last Page */}
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={validPage === totalPages}
              className="p-1.5 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Halaman Terakhir"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && totalItems === 0 && (
        <div className="py-12 flex flex-col items-center justify-center text-center p-6 bg-emerald-950/50 rounded-2xl border border-dashed border-emerald-700/60">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 flex items-center justify-center text-amber-400 mb-3 border border-amber-500/30">
            <Wheat className="w-7 h-7 animate-sway" />
          </div>
          <h4 className="text-sm font-black text-white">Belum Ada Data Petani Sawah</h4>
          <p className="text-xs text-emerald-300/70 mt-1 max-w-sm leading-relaxed">
            {search ? 'Tidak ada data yang cocok dengan pencarian Anda.' : 'Gunakan formulir di sebelah kiri untuk mendata anggota Poktan / Kartu Tani sawah pertama.'}
          </p>
        </div>
      )}
    </div>
  )
}