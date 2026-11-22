import React, { useState } from 'react'
import { SpatialBackground, HudViewportFrame } from '../components/layout'
import { TopNavBar } from '../components/navigation/top'
import { LeftSidebarDock } from '../components/navigation/sidebar'
import { CompanyProvider } from '../context/CompanyContext'
import { CompanyView } from '../components/company'

const NAV_ITEMS = ['Home', 'Graph', 'Roadmap', 'Company']

interface CompanyPageProps {
  onNavigateHome?: () => void
}

/**
 * CompanyPage — interactive group entity management, Revolut Pro treasury & rules,
 * document reconciliation, and interactive tax optimization network.
 * Keeps strict spatial HUD visual architecture, background and navbars.
 */
export const CompanyPage: React.FC<CompanyPageProps> = ({ onNavigateHome }) => {
  const [activeNav, setActiveNav] = useState(3) // 3 = 'Company'
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  const handleNavSelect = (index: number) => {
    setActiveNav(index)
    if (index === 0 && onNavigateHome) {
      onNavigateHome()
    }
  }

  return (
    <CompanyProvider>
      <SpatialBackground theme={theme} />
      <HudViewportFrame theme={theme}>
        {/* Top Floating Navbar (unchanged) */}
        <TopNavBar
          navItems={NAV_ITEMS}
          activeNavIndex={activeNav}
          onNavSelect={handleNavSelect}
          theme={theme}
        />

        {/* Main Content Area */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Sidebar (unchanged, centered) */}
          <LeftSidebarDock
            theme={theme}
            onThemeToggle={(newTheme) => setTheme(newTheme)}
          />

          {/* Central Area: Company View */}
          <CompanyView theme={theme} />
        </div>
      </HudViewportFrame>
    </CompanyProvider>
  )
}
