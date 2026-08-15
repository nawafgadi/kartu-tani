import React, { useState } from 'react'
import {
  LayoutDashboard,
  FileEdit,
  Users,
  Activity,
  Shield,
  Search,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  ExternalLink
} from 'lucide-react'
import { UserRecord } from '../types'
import NotificationsPopup from './NotificationsPopup'
import SettingsModal from './SettingsModal'

export type TabType = 'dashboard' | 'input' | 'farmers' | 'activity' | 'security'

interface PortalLayoutProps {
  activeTab: TabType
  onSelectTab: (tab: TabType) => void
  currentUser: UserRecord
  onLogout: () => void
  onRefreshData: () => void
  children: React.ReactNode
  searchQuery: string
  onSearchChange: (q: string) => void
}

export default function PortalLayout({
  activeTab,
  onSelectTab,
  currentUser,
  onLogout,
  onRefreshData,
  children,
  searchQuery,
  onSearchChange
}: PortalLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)

  // Dynamic search placeholder based on active tab
  const searchPlaceholder =
    activeTab === 'input'
      ? 'Search NIK, Name...'
      : activeTab === 'farmers'
      ? 'Search farmers, NIK...'
      : activeTab === 'security'
      ? 'Search...'
      : 'Search entries...'

  const navItems: { id: TabType; label: string; icon: React.ReactNode }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />
    },
    {
      id: 'input',
      label: 'Input Data',
      icon: <FileEdit className="w-4 h-4" />
    },
    {
      id: 'farmers',
      label: 'Farmer List',
      icon: <Users className="w-4 h-4" />
    },
    {
      id: 'activity',
      label: 'Activity Log',
      icon: <Activity className="w-4 h-4" />
    },
    {
      id: 'security',
      label: 'Security',
      icon: <Shield className="w-4 h-4" />
    }
  ]

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col lg:flex-row selection:bg-blue-600 selection:text-white">
      {/* Left Sidebar matching Photos 3, 4, 5, 6 */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Sidebar Top Brand Header */}
          <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center font-bold shadow-xs">
                <span className="text-lg">🚜</span>
              </div>
              <div>
                <h1 className="font-extrabold text-sm text-slate-900 tracking-tight leading-tight">
                  Kartu Tani
                </h1>
                <div className="text-[10px] text-slate-400 font-medium">Management Portal</div>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 mt-2">
            {navItems.map(item => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id)
                    setIsMobileMenuOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
                    isActive
                      ? 'bg-blue-50/80 text-blue-900 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-blue-900' : 'text-slate-500'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>

                  {/* Active Indicator Bar matching screenshots */}
                  {isActive && (
                    <div className="w-1 h-5 rounded-full bg-[#1e3a8a] absolute right-0" />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Sidebar Footer User Card */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center font-bold text-xs shrink-0">
                {currentUser.fullName.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {currentUser.fullName}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {currentUser.role || 'Officer'}
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              title="Keluar dari Portal"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar matching Photos 3, 4, 5, 6 */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          {/* Mobile hamburger menu */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg mr-2"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Search Input Bar */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={e => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-[#f8fafc] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-900 placeholder-slate-400 outline-none transition-all"
              />
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-3 sm:gap-4 ml-4">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotificationsOpen(!isNotificationsOpen)
                  setIsUserMenuOpen(false)
                }}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors relative cursor-pointer"
                title="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              </button>

              <NotificationsPopup
                isOpen={isNotificationsOpen}
                onClose={() => setIsNotificationsOpen(false)}
              />
            </div>

            {/* Settings Gear */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Pengaturan Portal"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* User Profile Pill matching Photo 3 & 4 */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsUserMenuOpen(!isUserMenuOpen)
                  setIsNotificationsOpen(false)
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full transition-all cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-xs">
                  {currentUser.fullName.charAt(0)}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-900 leading-tight">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight">
                    {currentUser.role || 'Data Entry Officer'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* User Dropdown Menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 top-12 w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-1 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs">
                  <div className="p-2 border-b border-slate-100 text-slate-500">
                    <div className="font-bold text-slate-900 truncate">{currentUser.fullName}</div>
                    <div className="text-[10px] truncate">{currentUser.email}</div>
                  </div>
                  <button
                    onClick={() => {
                      onSelectTab('security')
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-lg text-left"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Keamanan & 2FA</span>
                  </button>
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg text-left font-semibold"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Main Page Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onRefreshAll={onRefreshData}
        />
      )}
    </div>
  )
}
