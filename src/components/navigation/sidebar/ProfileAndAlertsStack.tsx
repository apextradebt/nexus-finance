import React from 'react'
import { UserAvatarBadge } from './UserAvatarBadge'
import { NotificationBellButton } from './NotificationBellButton'

interface ProfileAndAlertsStackProps {
  theme?: 'light' | 'dark'
  avatarUrl?: string
  isProfileActive?: boolean
  onProfileClick?: () => void
}

/**
 * ProfileAndAlertsStack — the upper floating vertical pill
 * containing Home, Avatar and Notification bell.
 */
export const ProfileAndAlertsStack: React.FC<ProfileAndAlertsStackProps> = ({
  theme = 'light',
  avatarUrl,
  isProfileActive = false,
  onProfileClick,
}) => {
  const isDark = theme === 'dark'

  return (
    <div
      className={`flex flex-col items-center gap-3 p-2.5 rounded-full backdrop-blur-md transition-colors duration-300 ${isDark
        ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_4px_20px_rgba(0,0,0,0.5)]'
        : 'bg-white/80 shadow-[0_4px_20px_rgba(0,0,0,0.07)]'
        }`}
    >
      <UserAvatarBadge src={avatarUrl} isActive={isProfileActive} onClick={onProfileClick} />
      <NotificationBellButton count={3} theme={theme} />
    </div>
  )
}
