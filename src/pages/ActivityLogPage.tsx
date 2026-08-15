import React, { useState, useEffect } from 'react'
import {
  History,
  Search,
  Filter,
  Download,
  Calendar,
  User,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileSpreadsheet
} from 'lucide-react'
import { getActivityLogs } from '../lib/db'
import { ActivityLogItem } from '../types'
import { toast } from 'sonner'
import * as XLSX from 'xlsx'

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<ActivityLogItem[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadLogs()
  }, [])

  async function loadLogs() {
    setLoading(true)
    try {
      const data = await getActivityLogs()
      setLogs(data.reverse())
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filteredLogs = logs.filter(log => {
    const matchSearch =
      !search.trim() ||
      log.user.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.recordId.toLowerCase().includes(search.toLowerCase())

    const matchStatus = statusFilter === 'All' || log.status === statusFilter
    return matchSearch && matchStatus
  })

  function getStatusBadge(status: ActivityLogItem['status']) {
    switch (status) {
      case 'Verified':
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#15803d]">
            Verified
          </span>
        )
      case 'Pending':
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#fef3c7] text-[#b45309]">
            Pending
          </span>
        )
      case 'Action Req.':
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#fee2e2] text-[#b91c1c]">
            Action Req.
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            {status}
          </span>
        )
    }
  }

  function exportAuditExcel() {
    if (logs.length === 0) {
      toast.error('Tidak ada log untuk diexport.')
      return
    }
    const rows = logs.map((l, i) => ({
      No: i + 1,
      'User / Official': l.user,
      'Action Performed': l.action,
      'Data Record ID': l.recordId,
      Timestamp: l.timestamp,
      Status: l.status
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Audit Logs')
    XLSX.writeFile(wb, `Kartu_Tani_Audit_Logs_${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success('Audit Log berhasil diunduh!')
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            System Activity Log
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete cryptographic audit trail of all transactions, edits, and validations.
          </p>
        </div>

        <button
          onClick={exportAuditExcel}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#1e3a8a] hover:bg-[#1e40af] text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Export Audit Log</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by user, action, or record ID..."
            className="w-full bg-white border border-slate-200 focus:border-blue-600 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-700 font-medium outline-none cursor-pointer"
        >
          <option value="All">All Statuses</option>
          <option value="Verified">Verified</option>
          <option value="Pending">Pending</option>
          <option value="Action Req.">Action Req.</option>
        </select>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-[#1e3a8a] text-white font-semibold">
              <tr>
                <th className="py-3 px-5">User / Official</th>
                <th className="py-3 px-4">Action performed</th>
                <th className="py-3 px-4">Data Record ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center text-xs font-semibold shrink-0">
                        <User className="w-3.5 h-3.5 text-blue-800" />
                      </div>
                      <span className="font-bold text-slate-900">{log.user}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-slate-600">{log.action}</td>
                  <td className="py-4 px-4 font-mono text-slate-500 font-medium">{log.recordId}</td>
                  <td className="py-4 px-4 text-slate-500">{log.timestamp}</td>
                  <td className="py-4 px-5 text-right">{getStatusBadge(log.status)}</td>
                </tr>
              ))}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Tidak ada aktivitas yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
