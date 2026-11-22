import React from 'react'

interface HudViewportFrameProps {
  children: React.ReactNode
  theme?: 'light' | 'dark'
}

/**
 * HudViewportFrame — the main semi-transparent bordered container
 * that frames the entire workspace area with generous rounding.
 */
export const HudViewportFrame: React.FC<HudViewportFrameProps> = ({
  children,
  theme = 'light',
}) => {
  const isDark = theme === 'dark'

  return (
    <div className="relative w-full h-screen p-3 md:p-4 flex">
      <div
        className={`relative flex-1 rounded-[36px] transition-colors duration-500 overflow-hidden flex flex-col ${isDark
          ? 'border border-cyan-500/20 bg-black/25 backdrop-blur-sm shadow-[0_0_50px_rgba(0,0,0,0.6)]'
          : ' border-white/40 border-2 bg-white/[0.04] backdrop-blur-xs shadow-[0_4px_30px_rgba(0,0,0,0.03)]'
          }`}
      >
        {children}
      </div>
    </div>
  )
}
