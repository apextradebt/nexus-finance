import React from 'react'
import { motion } from 'framer-motion'

interface CenterNavDockProps {
  items: string[]
  activeIndex: number
  onSelect: (index: number) => void
  theme?: 'light' | 'dark'
}

/**
 * CenterNavDock — the centered frosted pill containing
 * horizontal navigation links (Graph, Roadmap, Company).
 */
export const CenterNavDock: React.FC<CenterNavDockProps> = ({
  items,
  activeIndex,
  onSelect,
  theme = 'light',
}) => {
  const isDark = theme === 'dark'

  return (
    <nav
      className={`inline-flex items-center gap-1 px-1.5 py-1.5 rounded-full backdrop-blur-md transition-colors duration-300 ${
        isDark
          ? 'bg-slate-900/80 border border-slate-700/60 shadow-[0_4px_20px_rgba(0,0,0,0.4)]'
          : 'bg-white/90 shadow-[0_2px_12px_rgba(0,0,0,0.06)]'
      }`}
      role="tablist"
    >
      {items.map((item, i) => (
        <motion.button
          key={item}
          type="button"
          role="tab"
          aria-selected={i === activeIndex}
          onClick={() => onSelect(i)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          className={`relative px-5 py-2 rounded-full text-[13px] font-medium
                     transition-colors duration-200 cursor-pointer
                     focus-visible:outline-none focus-visible:ring-2
                     motion-reduce:transition-none ${
                       i === activeIndex
                         ? isDark
                           ? 'bg-white text-slate-950 font-semibold shadow-md'
                           : 'bg-[#1E293B] text-white shadow-sm'
                         : isDark
                         ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]'
                         : 'text-[#64748B] hover:text-[#1E293B] hover:bg-black/[0.04]'
                     }`}
        >
          {item}
        </motion.button>
      ))}
    </nav>
  )
}
