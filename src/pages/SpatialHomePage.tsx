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

const NAV_ITEMS = ['Home', 'Roadmap', 'Company']

/**
 * SpatialHomePage — the main Spatial HUD view assembling
 * the full layout: background, viewport frame, top nav, sidebar dock.
 * Seamlessly toggles between Home widgets, Roadmap Kanban, and Company management.
 */
export const SpatialHomePage: React.FC = () => {
  const [activeNav, setActiveNav] = useState(0) // Default to 3 ('Company')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  // Les classes « dark: » de Tailwind suivent le thème choisi dans l'appli
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <RoadmapProvider>
      <CompanyProvider>
        <SpatialBackground theme={theme} />
        <HudViewportFrame theme={theme}>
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
