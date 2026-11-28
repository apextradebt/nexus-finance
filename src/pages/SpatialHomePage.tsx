import React, { useEffect, useState } from 'react'
import { SpatialBackground, HudViewportFrame } from '../components/layout'
import { TopNavBar } from '../components/navigation/top'
import { LeftSidebarDock } from '../components/navigation/sidebar'
import { AnalyticsChartCard } from '../components/widgets/AnalyticsChartCard'
import { TaskListCard } from '../components/widgets/TaskListCard'
import { RoadmapProvider } from '../context/RoadmapContext'
import { RoadmapView } from '../components/roadmap'
import { CompanyProvider } from '../context/CompanyContext'
import { CompanyView } from '../components/company'
import { useAppUpdater } from '../hooks/useAppUpdater'
import { UpdateNotification } from '../components/updater/UpdateNotification'

const NAV_ITEMS = ['Home', 'Roadmap', 'Company']

/**
 * SpatialHomePage — the main Spatial HUD view assembling
 * the full layout: background, viewport frame, top nav, sidebar dock.
 * Seamlessly toggles between Home widgets, Roadmap Kanban, and Company management.
 */
export const SpatialHomePage: React.FC = () => {
  const [activeNav, setActiveNav] = useState(0) // Default to 3 ('Company')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const updater = useAppUpdater()

  // Les classes « dark: » de Tailwind suivent le thème choisi dans l'appli
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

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

          {/* Top Navigation */}
          <TopNavBar
            navItems={NAV_ITEMS}
            activeNavIndex={activeNav}
            onNavSelect={setActiveNav}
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
            />

            {/* Central Area: Selected Screen */}
            {activeNav === 2 ? (
              <CompanyView theme={theme} />
            ) : activeNav === 1 ? (
              <RoadmapView theme={theme} />
            ) : (
              /* Home Widgets Area (default for index 0 or other) */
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
        </HudViewportFrame>
      </CompanyProvider>
    </RoadmapProvider>
  )
}
