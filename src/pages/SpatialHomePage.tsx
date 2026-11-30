import React, { useEffect, useState } from 'react'
import { TopNavBar } from '../components/navigation/top/TopNavBar'
import { LeftSidebarDock } from '../components/navigation/sidebar/LeftSidebarDock'
import { CompanyView, HudViewportFrame, RoadmapView, SpatialBackground } from '../components'
import { ArborescenceView } from '../components/company/ArborescenceView'
import { SettingsView } from '../components/settings/SettingsView'
import { UpdateNotification } from '../components/updater/UpdateNotification'
import { RoadmapProvider } from '../context/RoadmapContext'
import { CompanyProvider } from '../context/CompanyContext'
import { useAppUpdater } from '../hooks/useAppUpdater'
import LoggedOutScreen from '../components/profile/LoggedOutScreen'
import ProfileDashboard from '../components/profile/ProfileDashboard'

const NAV_ITEMS = ['Home', 'Roadmap', 'Company', 'Arborescence']
type ActiveScreen = 'home' | 'roadmap' | 'company' | 'arborescence' | 'settings' | 'profile'
const NAV_INDEX_TO_SCREEN: ActiveScreen[] = ['home', 'roadmap', 'company', 'arborescence']

interface ProfileViewProps {
  theme?: 'light' | 'dark'
  onLogout?: () => void
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  theme: initialTheme = 'light',
  onLogout,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme)
  const [isLoggedOut, setIsLoggedOut] = useState(false)
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home')
  const updater = useAppUpdater()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const activeNavIndex = NAV_INDEX_TO_SCREEN.indexOf(activeScreen)

  const handleNavSelect = (index: number) => {
    setActiveScreen(NAV_INDEX_TO_SCREEN[index] ?? 'home')
  }

  const handleUpdateIconClick = () => {
    if (updater.status === 'available' || updater.status === 'downloading') {
      updater.openBanner()
    } else {
      void updater.checkForUpdates({ manual: true })
    }
  }

  return (
    <RoadmapProvider>
      <CompanyProvider>
        <SpatialBackground theme={theme} />
        <HudViewportFrame theme={theme}>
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
            <LoggedOutScreen
              theme={theme}
              onReconnect={() => {
                setIsLoggedOut(false)
                setActiveScreen('home')
              }}
            />
          ) : (
            <>
              <TopNavBar
                navItems={NAV_ITEMS}
                activeNavIndex={activeNavIndex}
                onNavSelect={handleNavSelect}
                theme={theme}
              />

              <div className="flex flex-1 overflow-hidden">
                <LeftSidebarDock
                  theme={theme}
                  onThemeToggle={setTheme}
                  updateStatus={updater.status}
                  updateVersion={updater.updateInfo?.version}
                  onUpdateClick={handleUpdateIconClick}
                  isProfileActive={activeScreen === 'profile' || activeScreen === 'home'}
                  onProfileClick={() => setActiveScreen('home')}
                  isSettingsActive={activeScreen === 'settings'}
                  onSettingsClick={() => setActiveScreen('settings')}
                />

                {activeScreen === 'company' ? (
                  <CompanyView theme={theme} />
                ) : activeScreen === 'arborescence' ? (
                  <ArborescenceView theme={theme} />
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
                ) : (
                  <ProfileDashboard
                    theme={theme}
                    onLogout={onLogout}
                    setIsLoggedOut={setIsLoggedOut}
                  />
                )}
              </div>
            </>
          )}
        </HudViewportFrame>
      </CompanyProvider>
    </RoadmapProvider>
  )
}
