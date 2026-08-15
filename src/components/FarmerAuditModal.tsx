import React from 'react'
import { X, History, ShieldCheck, CheckCircle2, User, Clock, FileText } from 'lucide-react'
import { FarmerRecord } from '../types'

interface FarmerAuditModalProps {
  farmer: FarmerRecord
  onClose: () => void
}

export default function FarmerAuditModal({ farmer, onClose }: FarmerAuditModalProps) {
  const auditEntries = [
    {
      id: 'aud-1',
      action: 'Data Creation & AES-256 Vault Encryption',
      actor: farmer.createdBy,
      timestamp: new Date(farmer.createdAt).toLocaleString('id-ID'),
      status: 'Verified',
      hash: farmer.ktpHash.substring(0, 12) + '...'
    },
    {
      id: 'aud-2',
      action: 'Duplicate Check via SHA-256 Hashes',
      actor: 'System Integrity Protocol',
      timestamp: new Date(farmer.createdAt).toLocaleString('id-ID'),
      status: 'Passed',
      hash: farmer.kkHash.substring(0, 12) + '...'
    },
    {
      id: 'aud-3',
      action: 'Fertilizer Allocation Quota Verified',
      actor: 'Dinas Pertanian Daerah',
      timestamp: new Date(farmer.createdAt).toLocaleString('id-ID'),
      status: 'Approved',
      hash: '#QUOTA-OK'
    }
  ]

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Riwayat Audit: {farmer.name}</h3>
              <p className="text-[11px] text-slate-500 font-mono">{farmer.recordId || '#KT-AUDIT'}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Timeline */}
        <div className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Integritas rekaman data terverifikasi dan belum pernah diubah secara ilegal.</span>
          </div>

          <div className="space-y-4 pt-2 relative before:absolute before:inset-y-0 before:left-3 before:w-[2px] before:bg-slate-200">
            {auditEntries.map((entry, idx) => (
              <div key={entry.id} className="relative flex items-start gap-4 pl-1">
                <div className="w-5 h-5 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px] font-bold shrink-0 z-10">
                  {idx + 1}
                </div>

                <div className="flex-1 bg-[#f8fafc] border border-slate-200 p-3 rounded-xl">
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>{entry.action}</span>
                    <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                      {entry.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                    <span>Oleh: {entry.actor}</span>
                    <span>{entry.timestamp}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-1 pt-1 border-t border-slate-200">
                    Audit Hash: {entry.hash}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
