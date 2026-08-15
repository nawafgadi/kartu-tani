import React, { useState, useEffect } from 'react'
import { seedInitialDataIfNeeded } from '../lib/db'
import { UserRecord } from '../types'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'
import PortalLayout, { TabType } from '../components/PortalLayout'
import DashboardOverview from './DashboardOverview'
import NewFarmerRegistration from './NewFarmerRegistration'
import RegisteredFarmers from './RegisteredFarmers'
import SecurityAdmin from './SecurityAdmin'
import ActivityLogPage from './ActivityLogPage'
import { toast } from 'sonner'

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null)
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null)
  const [authView, setAuthView] = useState<'login' | 'register'>('login')
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Seed default demo data on first startup
  useEffect(() => {
    seedInitialDataIfNeeded().catch(console.error)
  }, [])

  function handleLoginSuccess(user: UserRecord, key: CryptoKey) {
    setCurrentUser(user)
    setCryptoKey(key)
    setActiveTab('dashboard')
  }

  function handleLogout() {
    setCurrentUser(null)
    setCryptoKey(null)
    setAuthView('login')
    setActiveTab('dashboard')
    toast.info('Anda telah keluar dari Portal Kartu Tani.')
  }

  function handleRefreshAll() {
    setRefreshKey(prev => prev + 1)
  }

  // If user is not logged in: Show Login or Register
  if (!currentUser || !cryptoKey) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onNavigateToLogin={() => setAuthView('login')}
          onRegisterSuccess={(user, key) => handleLoginSuccess(user, key)}
        />
      )
    }

    return (
      <LoginPage
        onLoginSuccess={(user, key) => handleLoginSuccess(user, key)}
        onNavigateToRegister={() => setAuthView('register')}
      />
    )
  }

  // If user is logged in: Render Portal Shell with active tab
  return (
    <PortalLayout
      key={refreshKey}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      currentUser={currentUser}
      onLogout={handleLogout}
      onRefreshData={handleRefreshAll}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {activeTab === 'dashboard' && (
        <DashboardOverview
          onNavigateToTab={tab => setActiveTab(tab as TabType)}
        />
      )}

      {activeTab === 'input' && (
        <NewFarmerRegistration
          currentUser={currentUser}
          cryptoKey={cryptoKey}
          onRecordSaved={() => {
            handleRefreshAll()
            setActiveTab('farmers')
          }}
        />
      )}

      {activeTab === 'farmers' && (
        <RegisteredFarmers
          currentUser={currentUser}
          cryptoKey={cryptoKey}
          onNavigateToAddFarmer={() => setActiveTab('input')}
          searchQuery={searchQuery}
        />
      )}

      {activeTab === 'activity' && (
        <ActivityLogPage />
      )}

      {activeTab === 'security' && (
        <SecurityAdmin
          currentUser={currentUser}
          onNavigateToActivityLog={() => setActiveTab('activity')}
        />
      )}
    </PortalLayout>
  )
}