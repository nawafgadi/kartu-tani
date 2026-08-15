import React from 'react'
import { Wheat, Sprout, ShieldCheck, LogOut, Lock, Sun, Tractor, Trees } from 'lucide-react'

interface Props {
  username?: string
  onLogout: () => void
}

/**
 * Header component displays app title, security status, and user session in agricultural sawah padi style.
 */
export default function Header({ username, onLogout }: Props) {
  return (
    <header className="py-5 px-6 rounded-2xl glass-panel border border-emerald-500/30 shadow-2xl mb-8 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden bg-gradient-to-r from-emerald-950/90 via-green-950/80 to-amber-950/60">
      {/* Decorative organic green & gold glow */}
      <div className="absolute -top-12 -left-12 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Brand Title & Agricultural Icon */}
      <div className="flex items-center gap-4 z-10">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 via-green-600 to-amber-500 p-0.5 shadow-lg shadow-emerald-900/50 flex items-center justify-center shrink-0">
          <div className="w-full h-full bg-emerald-950 rounded-[14px] flex items-center justify-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-600/30 to-amber-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <Wheat className="w-7 h-7 text-amber-400 animate-sway shrink-0" />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-1.5">
              <span>Kartu Tani</span>
              <span className="text-amber-400 bg-gradient-to-r from-amber-400 to-emerald-300 bg-clip-text text-transparent">Sawah Pro</span>
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm">
              <Wheat className="w-3 h-3 text-amber-400" /> Lumbung Padi
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="w-3 h-3 text-emerald-400" /> Encrypted Vault
            </span>
          </div>
          <p className="text-xs text-emerald-200/80 mt-1 flex items-center gap-2">
            <Trees className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sistem Pengelolaan Data Petani Sawah & Alokasi Pupuk Terenkripsi</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
          </p>
        </div>
      </div>

      {/* User Info & Actions */}
      <div className="flex items-center gap-3 z-10">
        {username ? (
          <div className="flex items-center gap-3 bg-emerald-950/90 p-1.5 pl-3 rounded-full border border-emerald-600/40 shadow-inner">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-black border border-amber-500/40">
                🌾
              </div>
              <div className="text-xs">
                <div className="text-emerald-300/70 leading-none text-[10px] flex items-center gap-1 font-semibold">
                  <Tractor className="w-3 h-3 text-emerald-400" /> Petugas Poktan
                </div>
                <div className="font-bold text-amber-200 leading-tight">{username}</div>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 hover:text-white rounded-full text-xs font-semibold border border-rose-500/30 transition-all duration-200 active:scale-95 shadow-sm"
              title="Keluar dari sesi saat ini"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-300/80 bg-emerald-950/80 px-3.5 py-1.5 rounded-full border border-emerald-800/80">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-medium">Sesi Terkunci</span>
          </div>
        )}
      </div>
    </header>
  )
}