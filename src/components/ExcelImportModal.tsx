/**
 * File-level: Excel / CSV Import Modal component.
 *
 * Allows batch importing farmer records from .xlsx, .xls, or .csv files.
 * Automatically maps columns (Nama, KTP, KK, Alamat), performs duplicate checks via SHA-256,
 * encrypts KTP & KK with AES-256 Web Crypto API, and saves to IndexedDB.
 */

import React, { useState } from 'react'
import * as XLSX from 'xlsx'
import { sha256Base64, encryptString } from '../lib/crypto'
import { findFarmerByHashes, addFarmer } from '../lib/db'
import { toast } from 'sonner'
import {
  FileSpreadsheet,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  Download,
  FileText,
  RefreshCw,
  Sparkles,
  Info
} from 'lucide-react'

interface Props {
  isOpen: boolean
  onClose: () => void
  username: string
  cryptoKey: CryptoKey
  onImportComplete: () => void
}

interface ImportSummary {
  total: number
  success: number
  duplicates: number
  errors: number
}

export default function ExcelImportModal({
  isOpen,
  onClose,
  username,
  cryptoKey,
  onImportComplete
}: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null)
  const [summary, setSummary] = useState<ImportSummary | null>(null)

  if (!isOpen) return null

  /**
   * Handle dragover event
   */
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  /**
   * Handle drop file
   */
  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selected = e.dataTransfer.files[0]
      if (
        selected.name.endsWith('.xlsx') ||
        selected.name.endsWith('.xls') ||
        selected.name.endsWith('.csv')
      ) {
        setFile(selected)
        setSummary(null)
      } else {
        toast.error('Format file tidak didukung. Harap pilih file .xlsx, .xls, atau .csv')
      }
    }
  }

  /**
   * Handle file selection input
   */
  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0]
      setFile(selected)
      setSummary(null)
    }
  }

  /**
   * Generate sample template Excel file
   */
  function downloadTemplate() {
    const templateData = [
      {
        'Nama Petani': 'Budi Santoso',
        'No KTP (NIK)': '3301012304850001',
        'No KK': '3301011506080002',
        Alamat: 'Desa Sukamaju RT 02/RW 01, Kec. Maju'
      },
      {
        'Nama Petani': 'Siti Aminah',
        'No KTP (NIK)': '3301015607900003',
        'No KK': '3301011506080004',
        Alamat: 'Desa Tani Makmur RT 05/RW 02, Kec. Subur'
      }
    ]

    const worksheet = XLSX.utils.json_to_sheet(templateData)
    // Set column widths
    worksheet['!cols'] = [{ wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 40 }]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Petani')

    XLSX.writeFile(workbook, 'Template_Kartu_Tani.xlsx')
    toast.success('Template Excel berhasil diunduh!')
  }

  /**
   * Process and import Excel file rows with high performance batching.
   */
  async function processImport() {
    if (!file) {
      toast.error('Pilih file Excel terlebih dahulu.')
      return
    }

    setLoading(true)
    setSummary(null)

    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data)
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]

      // Convert sheet to JSON array
      const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' })

      if (rawRows.length === 0) {
        toast.error('File Excel kosong atau tidak memiliki data.')
        setLoading(false)
        return
      }

      let successCount = 0
      let duplicateCount = 0
      let errorCount = 0

      // Load existing hashes once for O(1) set check instead of thousands of DB reads
      const { ktpHashes, kkHashes } = await getAllFarmerHashes()
      const pendingBatch: FarmerRecord[] = []

      setProgress({ current: 0, total: rawRows.length })

      for (let i = 0; i < rawRows.length; i++) {
        const row = rawRows[i]
        
        // Update UI progress in chunks to prevent UI freeze
        if (i % 25 === 0 || i === rawRows.length - 1) {
          setProgress({ current: i + 1, total: rawRows.length })
          // allow browser UI thread to render progress bar
          await new Promise(r => setTimeout(r, 0))
        }

        // Flexible column mapping
        const name = String(row['Nama Petani'] || row['Nama'] || row['Name'] || row['nama'] || '').trim()
        const ktpRaw = String(row['No KTP (NIK)'] || row['No KTP'] || row['KTP'] || row['NIK'] || row['ktp'] || '').trim()
        const kkRaw = String(row['No KK'] || row['KK'] || row['No. KK'] || row['kk'] || '').trim()
        const address = String(row['Alamat'] || row['Address'] || row['alamat'] || '').trim()

        const cleanKtp = ktpRaw.replace(/\D/g, '')
        const cleanKk = kkRaw.replace(/\D/g, '')

        if (!name || cleanKtp.length !== 16 || cleanKk.length !== 16) {
          errorCount++
          continue
        }

        try {
          const ktpHash = await sha256Base64(cleanKtp)
          const kkHash = await sha256Base64(cleanKk)

          if (ktpHashes.has(ktpHash) || kkHashes.has(kkHash)) {
            duplicateCount++
            continue
          }

          // Add to sets to prevent duplicates within the same import file
          ktpHashes.add(ktpHash)
          kkHashes.add(kkHash)

          const payload = JSON.stringify({ ktp: cleanKtp, kk: cleanKk })
          const { ciphertext, iv } = await encryptString(payload, cryptoKey)

          const record: FarmerRecord = {
            name,
            address,
            ktpHash,
            kkHash,
            ciphertext,
            iv,
            createdBy: username,
            createdAt: new Date().toISOString()
          }

          pendingBatch.push(record)
          successCount++

          // Save batch in chunks of 200 items for high IDB performance
          if (pendingBatch.length >= 200) {
            await addFarmersBatch(pendingBatch)
            pendingBatch.length = 0
          }
        } catch (err) {
          console.error(err)
          errorCount++
        }
      }

      // Flush any remaining batch items
      if (pendingBatch.length > 0) {
        await addFarmersBatch(pendingBatch)
      }

      setSummary({
        total: rawRows.length,
        success: successCount,
        duplicates: duplicateCount,
        errors: errorCount
      })

      if (successCount > 0) {
        toast.success(`Berhasil mengimpor & mengenkripsi ${successCount} data petani!`)
        onImportComplete()
      } else if (duplicateCount > 0) {
        toast.warning(`Semua data dalam file sudah pernah didaftarkan (duplikat).`)
      } else {
        toast.error(`Format data dalam file tidak sesuai (periksa NIK/KK 16 digit).`)
      }
    } catch (err) {
      console.error(err)
      toast.error('Gagal membaca file Excel. Pastikan format file valid.')
    } finally {
      setLoading(false)
      setProgress(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden relative">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Import Data dari Excel (.xlsx / .csv)</h3>
              <p className="text-[11px] text-slate-400">Upload massal data petani terenkripsi otomatis</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* File Upload Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
              file
                ? 'border-emerald-500/60 bg-emerald-500/5'
                : 'border-slate-700 hover:border-emerald-500/50 bg-slate-950/40 hover:bg-slate-950/80'
            }`}
          >
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileSelect}
              className="hidden"
              id="excel-file-input"
            />
            <label htmlFor="excel-file-input" className="cursor-pointer block">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-emerald-400 mb-3">
                <Upload className="w-6 h-6" />
              </div>

              {file ? (
                <div>
                  <div className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{file.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    {(file.size / 1024).toFixed(1)} KB • Klik untuk mengganti file
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-xs font-bold text-slate-200">
                    Tarik & Lepas File Excel di Sini atau <span className="text-emerald-400 underline">Cari File</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Mendukung format .xlsx, .xls, dan .csv
                  </div>
                </div>
              )}
            </label>
          </div>

          {/* Template Download Hint */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <Info className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Belum punya format Excel?</span>
            </div>
            <button
              onClick={downloadTemplate}
              className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Template</span>
            </button>
          </div>

          {/* Progress Bar */}
          {loading && progress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Memproses & mengenkripsi data...</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Import Summary Results */}
          {summary && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
              <div className="font-bold text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Hasil Proses Import Excel:</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="text-emerald-400 text-base font-extrabold">{summary.success}</div>
                  <div className="text-[10px] text-slate-400 font-sans mt-0.5">Sukses Diimpor</div>
                </div>
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <div className="text-amber-400 text-base font-extrabold">{summary.duplicates}</div>
                  <div className="text-[10px] text-slate-400 font-sans mt-0.5">Duplikat Ditolak</div>
                </div>
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                  <div className="text-rose-400 text-base font-extrabold">{summary.errors}</div>
                  <div className="text-[10px] text-slate-400 font-sans mt-0.5">Format Gagal</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
          >
            Tutup
          </button>
          <button
            onClick={processImport}
            disabled={!file || loading}
            className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950/60 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Mulai Import Excel</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
