import React, { useEffect, useState } from 'react'
import { ShieldCheck, Users, ClipboardCheck, FilePlus2, Shield, ArrowRight, CheckCircle2, Clock, AlertTriangle } from 'lucide-react'
import { getActivityLogs, getFarmerCount, getAllFarmers } from '../lib/db'
import { ActivityLogItem } from '../types'

interface DashboardOverviewProps {
  onNavigateToTab: (tab: string) => void
  onNavigateToFarmerDetail?: (farmerName: string) => void
}

export default function DashboardOverview({ onNavigateToTab }: DashboardOverviewProps) {
  const [logs, setLogs] = useState<ActivityLogItem[]>([])
  const [farmerCount, setFarmerCount] = useState<number>(14289)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      const dbLogs = await getActivityLogs()
      setLogs(dbLogs)

      const dbFarmers = await getAllFarmers()
      // If user added custom farmers, add to baseline count 14289 or display dynamic
      const count = dbFarmers.length > 5 ? 14284 + dbFarmers.length : 14289
      setFarmerCount(count)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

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

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header matching Photo 6 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            System status and key metrics for agricultural data management.
          </p>
        </div>

        {/* Right Badge: AES-256 Encrypted Session */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold shrink-0 self-start sm:self-auto shadow-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>AES-256 Encrypted Session</span>
        </div>
      </div>

      {/* 4 Stat Cards Row matching Photo 6 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Farmers Registered */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Total Farmers Registered</span>
            <div className="w-8 h-8 rounded-full bg-blue-900 text-white flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-slate-900 tracking-tight">
              {farmerCount.toLocaleString('en-US')}
            </div>
            <div className="text-[11px] font-medium text-slate-500 mt-1">
              +12% from last month
            </div>
          </div>
        </div>

        {/* Card 2: Pending Validations */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">Pending Validations</span>
            <div className="w-8 h-8 rounded-full bg-[#854d0e] text-white flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-slate-900 tracking-tight">432</div>
            <div className="text-[11px] font-medium text-slate-500 mt-1">
              Requires immediate attention
            </div>
          </div>
        </div>

        {/* Card 3: New Entries Today */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-600">New Entries Today</span>
            <div className="w-8 h-8 rounded-full bg-[#15803d] text-white flex items-center justify-center shrink-0">
              <FilePlus2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-slate-900 tracking-tight">89</div>
            <div className="text-[11px] font-medium text-slate-500 mt-1">
              Active sync operational
            </div>
          </div>
        </div>

        {/* Card 4: System Integrity (Dark Blue Card matching Photo 6) */}
        <div className="bg-[#1e3a8a] text-white rounded-2xl p-5 shadow-md flex flex-col justify-between relative overflow-hidden">
          {/* Subtle curved watermark overlay */}
          <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full border-4 border-blue-500/20 pointer-events-none" />
          <div className="absolute -right-2 -bottom-2 w-20 h-20 rounded-full border-4 border-blue-400/20 pointer-events-none" />

          <div className="flex items-start justify-between relative z-10">
            <span className="text-xs font-semibold text-blue-200">System Integrity</span>
            <Shield className="w-4 h-4 text-blue-200" />
          </div>
          <div className="mt-4 relative z-10">
            <div className="text-xl font-bold text-white tracking-tight">Secure & Active</div>
            <div className="text-[11px] text-blue-200/90 mt-1 leading-snug">
              Data encryption protocols running nominally.
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Log Table Card matching Photo 6 */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {/* Table Header Section */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Activity Log</h2>
          <button
            onClick={() => onNavigateToTab('activity')}
            className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            View All
          </button>
        </div>

        {/* Table Data */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            {/* Navy Table Header matching Photo 6 */}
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
              {logs.slice(0, 5).map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  {/* User / Official */}
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center text-xs font-semibold shrink-0">
                        <Users className="w-3.5 h-3.5 text-blue-800" />
                      </div>
                      <span className="font-semibold text-slate-900">{log.user}</span>
                    </div>
                  </td>

                  {/* Action performed */}
                  <td className="py-4 px-4 text-slate-600">{log.action}</td>

                  {/* Data Record ID */}
                  <td className="py-4 px-4 font-mono text-slate-500 font-medium">{log.recordId}</td>

                  {/* Timestamp */}
                  <td className="py-4 px-4 text-slate-500">{log.timestamp}</td>

                  {/* Status Badge */}
                  <td className="py-4 px-5 text-right">{getStatusBadge(log.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
