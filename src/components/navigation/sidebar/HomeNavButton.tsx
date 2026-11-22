import React from 'react'
import { motion } from 'framer-motion'
import { Home } from 'lucide-react'

interface HomeNavButtonProps {
  theme?: 'light' | 'dark'
  onClick?: () => void
}

/**
 * HomeNavButton — circular active button with a house icon.
 */
export const HomeNavButton: React.FC<HomeNavButtonProps> = ({
  theme = 'light',
  onClick,
}) => {
  const isDark = theme === 'dark'

  return (
    <motion.button
      type="button"
      aria-label="Home"
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`flex items-center justify-center w-10 h-10 rounded-full
                 cursor-pointer transition-colors duration-200
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
                 motion-reduce:transition-none ${
                   isDark
                     ? 'bg-white text-slate-950 shadow-[0_0_15px_rgba(255,255,255,0.25)] focus-visible:ring-white focus-visible:ring-offset-slate-900'
                     : 'bg-[#1E293B] text-white shadow-md focus-visible:ring-[#1E293B]/40 focus-visible:ring-offset-2'
                 }`}
    >
      <Home size={18} strokeWidth={2} />
    </motion.button>
  )
}
