import React from 'react'
import { ProfileAndAlertsStack } from './ProfileAndAlertsStack'
import { UtilityControlDock } from './UtilityControlDock'
import type { UpdateStatus } from '../../../hooks/useAppUpdater'

interface LeftSidebarDockProps {
  theme?: 'light' | 'dark'
  onThemeToggle?: (theme: 'light' | 'dark') => void
  updateStatus?: UpdateStatus
  updateVersion?: string
  onUpdateClick?: () => void
  avatarUrl?: string
  isProfileActive?: boolean
  onProfileClick?: () => void
  isSettingsActive?: boolean
  onSettingsClick?: () => void
}

/**
 * LeftSidebarDock — full-height sidebar layout with both groups
 * vertically centered together on the left edge of the screen.
 */
export const LeftSidebarDock: React.FC<LeftSidebarDockProps> = ({
  theme = 'light',
  onThemeToggle,
  updateStatus,
  updateVersion,
  onUpdateClick,
  avatarUrl,
  isProfileActive,
  onProfileClick,
  isSettingsActive,
  onSettingsClick,
}) => {
  return (
    <aside
      className="flex flex-col items-center justify-center gap-6 py-4 px-2"
      aria-label="Sidebar navigation"
    >
      <ProfileAndAlertsStack
        theme={theme}
        avatarUrl={avatarUrl}
        isProfileActive={isProfileActive}
        onProfileClick={onProfileClick}
      />
      <UtilityControlDock
        theme={theme}
        onThemeToggle={onThemeToggle}
        updateStatus={updateStatus}
        updateVersion={updateVersion}
        onUpdateClick={onUpdateClick}
        isSettingsActive={isSettingsActive}
        onSettingsClick={onSettingsClick}
      />
    </aside>
  )
}
