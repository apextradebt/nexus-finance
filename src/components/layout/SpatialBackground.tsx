import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import bgLight from '../../assets/bg-light.jpg'
import bgDark from '../../assets/bg-dark.jpg'

interface SpatialBackgroundProps {
  theme?: 'light' | 'dark'
}

/**
 * SpatialBackground — renders high-fidelity generated 3D architectural backdrops:
 *   - Light mode: Pristine luminous white room with subtle ambient lights and architectural curves.
 *   - Dark mode: Deep moody sci-fi space with neon LED edge-lighting illuminating futuristic contours.
 * Includes smooth cross-fade animation when switching themes.
 */
export const SpatialBackground: React.FC<SpatialBackgroundProps> = ({ theme = 'light' }) => {
  const isDark = theme === 'dark'

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden select-none" aria-hidden="true">
      {/* Dynamic Background Image cross-fade */}
      <AnimatePresence mode="sync">
        <motion.div
          key={theme}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${isDark ? bgDark : bgLight})`,
          }}
        />
      </AnimatePresence>

      {/* Atmospheric Vignette & Lighting Overlays */}
      {isDark ? (
        <>
          {/* Dark ambient depth overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/40" />

          {/* Subtle horizontal scanning line */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(56,189,248,0.03)_50%,transparent_100%)] opacity-40 pointer-events-none" />
        </>
      ) : (
        <>
          {/* Luminous warm-white atmospheric overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-white/20 via-transparent to-white/40" />


        </>
      )}
    </div>
  )
}
