import React, { useState } from 'react'
import { SpatialBackground, HudViewportFrame } from '../components/layout'
import { TopNavBar } from '../components/navigation/top'
import { LeftSidebarDock } from '../components/navigation/sidebar'
import { CompanyProvider } from '../context/CompanyContext'
import { ArborescenceView } from '../components/company/ArborescenceView'

const NAV_ITEMS = ['Home', 'Roadmap', 'Company', 'Arborescence']

export const ArborescencePage: React.FC = () => {
  const [activeNav, setActiveNav] = useState(3)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  return (
    <CompanyProvider>
      <SpatialBackground theme={theme} />
      <HudViewportFrame theme={theme}>
        <TopNavBar
          navItems={NAV_ITEMS}
          activeNavIndex={activeNav}
          onNavSelect={setActiveNav}
          theme={theme}
        />
        <div className="flex flex-1 overflow-hidden">
          <LeftSidebarDock
            theme={theme}
            onThemeToggle={(newTheme) => setTheme(newTheme)}
          />
          <ArborescenceView theme={theme} />
        </div>
      </HudViewportFrame>
    </CompanyProvider>
  )
}
