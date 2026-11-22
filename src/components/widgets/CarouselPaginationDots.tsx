import React from 'react'
import { motion } from 'framer-motion'

interface CarouselPaginationDotsProps {
  total: number
  activeIndex: number
  onSelect?: (index: number) => void
  theme?: 'light' | 'dark'
}

/**
 * CarouselPaginationDots — a row of small dots indicating the
 * current slide in a card carousel.
 */
export const CarouselPaginationDots: React.FC<CarouselPaginationDotsProps> = ({
  total,
  activeIndex,
  onSelect,
  theme = 'light',
}) => {
  const isDark = theme === 'dark'

  return (
    <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Chart carousel">
      {Array.from({ length: total }).map((_, i) => (
        <motion.button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === activeIndex}
          aria-label={`Chart ${i + 1}`}
          onClick={() => onSelect?.(i)}
          whileHover={{ scale: 1.3 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          className={`rounded-full cursor-pointer transition-all duration-200
                     focus-visible:outline-none focus-visible:ring-2
                     motion-reduce:transition-none
                     ${
                       i === activeIndex
                         ? isDark
                           ? 'w-2.5 h-2.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.7)]'
                           : 'w-2.5 h-2.5 bg-[#1E293B]'
                         : isDark
                         ? 'w-2 h-2 bg-slate-700 hover:bg-slate-500'
                         : 'w-2 h-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                     }`}
        />
      ))}
    </div>
  )
}
