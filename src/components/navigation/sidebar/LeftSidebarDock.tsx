import React from 'react'
import { ProfileAndAlertsStack } from './ProfileAndAlertsStack'
import { UtilityControlDock } from './UtilityControlDock'

interface LeftSidebarDockProps {
  theme?: 'light' | 'dark'
  onThemeToggle?: (theme: 'light' | 'dark') => void
}

/**
 * LeftSidebarDock — full-height sidebar layout with both groups
 * vertically centered together on the left edge of the screen.
 */
export const LeftSidebarDock: React.FC<LeftSidebarDockProps> = ({
  theme = 'light',
  onThemeToggle,
}) => {
  return (
    <aside
      className="flex flex-col items-center justify-center gap-6 py-4 px-2"
      aria-label="Sidebar navigation"
    >
      <ProfileAndAlertsStack theme={theme} />
      <UtilityControlDock theme={theme} onThemeToggle={onThemeToggle} />
    </aside>
  )
}
