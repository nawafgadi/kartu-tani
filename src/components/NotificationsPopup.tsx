import React from 'react'
import { Bell, ShieldCheck, UserCheck, AlertTriangle, CheckCircle2, X } from 'lucide-react'

interface NotificationsPopupProps {
  isOpen: boolean
  onClose: () => void
}

export default function NotificationsPopup({ isOpen, onClose }: NotificationsPopupProps) {
  if (!isOpen) return null

  const notifications = [
    {
      id: 1,
      title: 'Sinkronisasi Data Poktan Berhasil',
      desc: 'Batch #8890 berhasil diverifikasi dan dienkripsi AES-256.',
      time: '15 menit yang lalu',
      type: 'success'
    },
    {
      id: 2,
      title: 'Pembaruan Kuota Pupuk Subsidi 2024',
      desc: 'Alokasi pupuk NPK dan Urea wilayah Jawa Tengah telah disesuaikan.',
      time: '1 jam yang lalu',
      type: 'info'
    },
    {
      id: 3,
      title: 'Pemeriksaan Keamanan Firewall Rutin',
      desc: '0 anomali terdeteksi pada koneksi enkripsi peramban.',
      time: '3 jam yang lalu',
      type: 'shield'
    }
  ]

  return (
    <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-800" />
          <span className="text-xs font-bold text-slate-900">Notifikasi Sistem</span>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
        {notifications.map(n => (
          <div key={n.id} className="p-3.5 hover:bg-slate-50 transition-colors text-xs space-y-1">
            <div className="font-bold text-slate-900 flex items-center justify-between">
              <span>{n.title}</span>
              <span className="text-[10px] text-slate-400 font-normal">{n.time}</span>
            </div>
            <p className="text-slate-500 text-[11px] leading-relaxed">{n.desc}</p>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-slate-100 bg-slate-50/50 text-center">
        <button
          onClick={onClose}
          className="text-xs font-bold text-blue-800 hover:text-blue-900"
        >
          Tandai Semua Sudah Dibaca
        </button>
      </div>
    </div>
  )
}
