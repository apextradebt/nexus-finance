import React, { useEffect, useRef, useState } from 'react'
import { TopNavBar } from '../components/navigation/top/TopNavBar'
import { LeftSidebarDock } from '../components/navigation/sidebar/LeftSidebarDock'
import { CompanyView, HudViewportFrame, RoadmapView, SpatialBackground } from '../components'
import { ArborescenceView } from '../components/company/ArborescenceView'
import { SettingsView } from '../components/settings/SettingsView'
import { UpdateNotification } from '../components/updater/UpdateNotification'
import { RoadmapProvider } from '../context/RoadmapContext'
import { CompanyProvider } from '../context/CompanyContext'
import { useAppUpdater } from '../hooks/useAppUpdater'
import EcranConnexion from '../components/auth/EcranConnexion'
import EcranChangementMotDePasse from '../components/auth/EcranChangementMotDePasse'
import { AdminUsersView } from '../components/admin/AdminUsersView'
import {
  deconnecter,
  getUtilisateur,
  rafraichirProfilSession,
  SESSION_CHANGED_EVENT,
} from '../services/session'
import ProfileDashboard from '../components/profile/ProfileDashboard'

const BASE_NAV_ITEMS = ['Home', 'Projet', 'Company']
type ActiveScreen = 'home' | 'roadmap' | 'company' | 'arborescence' | 'admin' | 'settings' | 'profile'
const BASE_NAV_SCREENS: ActiveScreen[] = ['home', 'roadmap', 'company']

interface ProfileViewProps {
  theme?: 'light' | 'dark'
  onLogout?: () => void
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  theme: initialTheme = 'light',
  onLogout,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme)
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home')
  const updater = useAppUpdater()

  // Session : l'application ne s'affiche (et ne charge ses données) qu'une fois connecté
  const [utilisateur, setUtilisateur] = useState(getUtilisateur)
  const [messageConnexion, setMessageConnexion] = useState<string | null>(null)
  const deconnexionVolontaire = useRef(false)
  useEffect(() => {
    const surChangement = () => {
      const u = getUtilisateur()
      setUtilisateur((avant) => {
        if (avant && !u && !deconnexionVolontaire.current)
          setMessageConnexion('Votre session a expiré. Reconnectez-vous.')
        if (u) setMessageConnexion(null)
        deconnexionVolontaire.current = false
        return u
      })
      if (u) setActiveScreen('home')
    }
    window.addEventListener(SESSION_CHANGED_EVENT, surChangement)
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, surChangement)
  }, [])
  const setIsLoggedOut = (loggedOut: boolean) => {
    if (!loggedOut) return
    deconnexionVolontaire.current = true
    setMessageConnexion('Vous êtes déconnecté.')
    deconnecter()
  }

  useEffect(() => {
    if (utilisateur?.sub) {
      void rafraichirProfilSession()
    }
  }, [utilisateur?.sub])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const navItems = utilisateur?.admin
    ? [...BASE_NAV_ITEMS, 'Arborescence', 'Admin']
    : BASE_NAV_ITEMS
  const navScreens: ActiveScreen[] = utilisateur?.admin
    ? [...BASE_NAV_SCREENS, 'arborescence', 'admin']
    : BASE_NAV_SCREENS
  const activeNavIndex = navScreens.indexOf(activeScreen)

  const handleNavSelect = (index: number) => {
    setActiveScreen(navScreens[index] ?? 'home')
  }

  const handleUpdateIconClick = () => {
    if (updater.status === 'available' || updater.status === 'downloading') {
      updater.openBanner()
    } else {
      void updater.checkForUpdates({ manual: true })
    }
  }

  if (!utilisateur) {
    return (
      <>
        <SpatialBackground theme={theme} />
        <HudViewportFrame theme={theme}>
          <EcranConnexion theme={theme} message={messageConnexion} />
        </HudViewportFrame>
      </>
    )
  }

  if (utilisateur.doitChangerMotDePasse) {
    return (
      <>
        <SpatialBackground theme={theme} />
        <HudViewportFrame theme={theme}>
          <EcranChangementMotDePasse theme={theme} nomUtilisateur={utilisateur.nom} />
        </HudViewportFrame>
      </>
    )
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

          {(
            <>
              <TopNavBar
                navItems={navItems}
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
                ) : activeScreen === 'arborescence' && utilisateur.admin ? (
                  <ArborescenceView theme={theme} />
                ) : activeScreen === 'roadmap' ? (
                  <RoadmapView theme={theme} />
                ) : activeScreen === 'admin' && utilisateur.admin ? (
                  <AdminUsersView theme={theme} />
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
                    onNavigateScreen={(screen) => setActiveScreen(screen)}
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
