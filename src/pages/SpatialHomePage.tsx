import React, { useEffect, useState } from 'react'
import { LogIn, Shield } from 'lucide-react'
import { SpatialBackground, HudViewportFrame } from '../components/layout'
import { TopNavBar } from '../components/navigation/top'
import { LeftSidebarDock } from '../components/navigation/sidebar'
import { AnalyticsChartCard } from '../components/widgets/AnalyticsChartCard'
import { TaskListCard } from '../components/widgets/TaskListCard'
import { RoadmapProvider } from '../context/RoadmapContext'
import { RoadmapView } from '../components/roadmap'
import { CompanyProvider } from '../context/CompanyContext'
import { CompanyView } from '../components/company'
import { SettingsView } from '../components/settings/SettingsView'
import { ProfileView } from '../components/profile/ProfileView'
import { useAppUpdater } from '../hooks/useAppUpdater'
import { UpdateNotification } from '../components/updater/UpdateNotification'

const NAV_ITEMS = ['Home', 'Roadmap', 'Company']
type ActiveScreen = 'home' | 'roadmap' | 'company' | 'settings' | 'profile'

const NAV_INDEX_TO_SCREEN: ActiveScreen[] = ['home', 'roadmap', 'company']

/**
 * SpatialHomePage — the main Spatial HUD view assembling
 * the full layout: background, viewport frame, top nav, sidebar dock.
 * Seamlessly toggles between Home, Roadmap, Company, Settings, and Profile views.
 */
export const SpatialHomePage: React.FC = () => {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined)
  const [isLoggedOut, setIsLoggedOut] = useState(false)
  const updater = useAppUpdater()

  // Les classes « dark: » de Tailwind suivent le thème choisi dans l'appli
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const activeNavIndex = NAV_INDEX_TO_SCREEN.indexOf(activeScreen)

  const handleNavSelect = (index: number) => {
    const next = NAV_INDEX_TO_SCREEN[index] ?? 'home'
    setActiveScreen(next)
  }

  const handleUpdateIconClick = () => {
    if (updater.status === 'available' || updater.status === 'downloading') {
      updater.openBanner()
    } else {
      void updater.checkForUpdates({ manual: true })
    }
  }

  const isDark = theme === 'dark'

  return (
    <RoadmapProvider>
      <CompanyProvider>
        <SpatialBackground theme={theme} />
        <HudViewportFrame theme={theme}>
          {/* Notification de mise à jour Tauri */}
          <UpdateNotification
            theme={theme}
            status={updater.status}
            updateInfo={updater.updateInfo}
            progress={updater.progress}
            error={updater.error}
            isVisible={updater.isBannerVisible}
            onInstall={() => void updater.installUpdate()}
            onRetry={() => void updater.checkForUpdates({ manual: true })}
            onDismiss={updater.dismissBanner}
          />

          {isLoggedOut ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <div
                className={`w-full max-w-md rounded-[32px] p-8 text-center backdrop-blur-xl ${
                  isDark
                    ? 'border border-slate-700/60 bg-slate-900/85 text-white shadow-[0_16px_48px_rgba(0,0,0,0.55)]'
                    : 'border border-white/80 bg-white/90 text-slate-900 shadow-[0_16px_48px_rgba(15,23,42,0.12)]'
                }`}
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
                  <Shield size={28} />
                </div>
                <h1 className="mt-4 text-xl font-bold">Session déconnectée</h1>
                <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Vous avez été déconnecté de Nexus Finance. Cliquez ci-dessous pour reprendre votre session.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoggedOut(false)
                    setActiveScreen('home')
                  }}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600"
                >
                  <LogIn size={16} />
                  Se reconnecter
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Top Navigation */}
              <TopNavBar
                navItems={NAV_ITEMS}
                activeNavIndex={activeNavIndex}
                onNavSelect={handleNavSelect}
                theme={theme}
              />

              {/* Main content area */}
              <div className="flex flex-1 overflow-hidden">
                {/* Left sidebar centered with Profile stack & Utility controls */}
                <LeftSidebarDock
                  theme={theme}
                  onThemeToggle={(newTheme) => setTheme(newTheme)}
                  updateStatus={updater.status}
                  updateVersion={updater.updateInfo?.version}
                  onUpdateClick={handleUpdateIconClick}
                  avatarUrl={avatarUrl}
                  isProfileActive={activeScreen === 'profile'}
                  onProfileClick={() => setActiveScreen('profile')}
                  isSettingsActive={activeScreen === 'settings'}
                  onSettingsClick={() => setActiveScreen('settings')}
                />

                {/* Central Area: Selected Screen */}
                {activeScreen === 'company' ? (
                  <CompanyView theme={theme} />
                ) : activeScreen === 'roadmap' ? (
                  <RoadmapView theme={theme} />
                ) : activeScreen === 'settings' ? (
                  <SettingsView
                    theme={theme}
                    onThemeChange={setTheme}
                    updateStatus={updater.status}
                    updateVersion={updater.updateInfo?.version}
                    onCheckUpdates={() => void updater.checkForUpdates({ manual: true })}
                    onInstallUpdate={() => void updater.installUpdate()}
                  />
                ) : activeScreen === 'profile' ? (
                  <ProfileView
                    theme={theme}
                    onLogout={() => setIsLoggedOut(true)}
                    onAvatarChange={setAvatarUrl}
                  />
                ) : (
                  /* Home Widgets Area */
                  <div className="flex-1 flex items-end gap-5 p-5 pb-6">
                    {/* Analytics chart card — left */}
                    <div className="flex-1 max-w-[480px]">
                      <AnalyticsChartCard theme={theme} />
                    </div>

                    {/* Task list card — right */}
                    <div className="absolute right-0 mr-6 max-w-[400px]">
                      <TaskListCard theme={theme} />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </HudViewportFrame>
      </CompanyProvider>
    </RoadmapProvider>
  )
}
