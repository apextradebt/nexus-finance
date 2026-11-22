import React from 'react'
import { ActionPillButton } from './ActionPillButton'
import { CenterNavDock } from './CenterNavDock'

interface TopNavBarProps {
  navItems: string[]
  activeNavIndex: number
  onNavSelect: (index: number) => void
  theme?: 'light' | 'dark'
}

/**
 * TopNavBar — the floating top navigation bar with:
 *   left:   "Simulation" pill button
 *   center: nav dock (Graph / Roadmap / Company)
 *   right:  "New Quote" pill button
 */
export const TopNavBar: React.FC<TopNavBarProps> = ({
  navItems,
  activeNavIndex,
  onNavSelect,
  theme = 'light',
}) => {
  return (
    <div className="flex items-center justify-between px-6 py-4">
      <ActionPillButton label="Simulation" arrowPosition="left" theme={theme} />
      <CenterNavDock
        items={navItems}
        activeIndex={activeNavIndex}
        onSelect={onNavSelect}
        theme={theme}
      />
      <ActionPillButton label="New Quote" arrowPosition="right" theme={theme} />
    </div>
  )
}
