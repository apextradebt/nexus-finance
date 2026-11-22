import React from 'react'
import { motion } from 'framer-motion'
import { Bell } from 'lucide-react'

interface NotificationBellButtonProps {
  theme?: 'light' | 'dark'
  count?: number
  onClick?: () => void
}

/**
 * NotificationBellButton — bell icon with a red notification badge.
 */
export const NotificationBellButton: React.FC<NotificationBellButtonProps> = ({
  theme = 'light',
  count = 3,
  onClick,
}) => {
  const isDark = theme === 'dark'

  return (
    <motion.button
      type="button"
      aria-label={`Notifications${count > 0 ? `, ${count} unread` : ''}`}
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`relative flex items-center justify-center w-10 h-10 rounded-full
                 transition-colors duration-200 cursor-pointer
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
                 motion-reduce:transition-none ${
                   isDark
                     ? 'text-slate-400 hover:text-white hover:bg-white/10 focus-visible:ring-slate-400 focus-visible:ring-offset-slate-900'
                     : 'text-[#64748B] hover:text-[#1E293B] hover:bg-white/40 focus-visible:ring-[#1E293B]/40 focus-visible:ring-offset-2'
                 }`}
    >
      <Bell size={20} strokeWidth={1.8} />
      {count > 0 && (
        <span
          className="absolute -top-0.5 -right-0.5 flex items-center justify-center
                     min-w-[18px] h-[18px] px-1 rounded-full
                     bg-[#EF4444] text-white text-[10px] font-bold
                     shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          aria-hidden="true"
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </motion.button>
  )
}
