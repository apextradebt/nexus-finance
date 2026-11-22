import React, { useState } from 'react'
import { SpatialBackground, HudViewportFrame } from '../components/layout'
import { TopNavBar } from '../components/navigation/top'
import { LeftSidebarDock } from '../components/navigation/sidebar'
import { RoadmapProvider } from '../context/RoadmapContext'
import { RoadmapView } from '../components/roadmap'

const NAV_ITEMS = ['Home', 'Graph', 'Roadmap', 'Company']

interface RoadmapPageProps {
  onNavigateHome?: () => void
}

/**
 * RoadmapPage — interactive project roadmap with Task Timeline Kanban,
 * files cloud drag & drop, and markdown notes.
 * Keeps strict spatial HUD visual architecture, background and navbars.
 */
export const RoadmapPage: React.FC<RoadmapPageProps> = ({ onNavigateHome }) => {
  const [activeNav, setActiveNav] = useState(2) // 2 = 'Roadmap'
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  const handleNavSelect = (index: number) => {
    setActiveNav(index)
    if (index === 0 && onNavigateHome) {
      onNavigateHome()
    }
  }

  return (
    <RoadmapProvider>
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

          {/* Central Area: Roadmap View */}
          <RoadmapView theme={theme} />
        </div>
      </HudViewportFrame>
    </RoadmapProvider>
  )
}
