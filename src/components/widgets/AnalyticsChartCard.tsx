import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CarouselPaginationDots } from './CarouselPaginationDots'

interface AnalyticsChartCardProps {
  theme?: 'light' | 'dark'
}

/** Mock data points for the chart */
const chartDataSets = [
  [20, 35, 28, 50, 42, 60, 55, 70, 65, 80, 75, 90],
  [40, 30, 55, 45, 70, 50, 80, 60, 75, 85, 70, 95],
  [15, 25, 40, 35, 30, 55, 45, 60, 70, 65, 80, 85],
  [50, 45, 60, 40, 65, 55, 70, 80, 75, 90, 85, 92],
  [30, 50, 35, 60, 45, 55, 70, 65, 80, 75, 85, 88],
  [10, 20, 30, 45, 55, 40, 60, 75, 65, 80, 90, 95],
]

const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function mapPoints(data: number[], width: number, height: number, padding: number) {
  const maxVal = Math.max(...data, 100)
  const stepX = (width - padding * 2) / (data.length - 1)
  return data.map((v, i) => ({
    x: padding + i * stepX,
    y: height - padding - (v / maxVal) * (height - padding * 2),
  }))
}

function buildSmoothPath(data: number[], width: number, height: number, padding = 0): string {
  const stepX = (width - padding * 2) / (data.length - 1)
  const points = mapPoints(data, width, height, padding)

  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const cp1x = points[i].x + stepX / 3
    const cp1y = points[i].y
    const cp2x = points[i + 1].x - stepX / 3
    const cp2y = points[i + 1].y
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i + 1].x} ${points[i + 1].y}`
  }
  return d
}

function buildAreaPath(data: number[], width: number, height: number, padding = 0): string {
  const linePath = buildSmoothPath(data, width, height, padding)
  const pts = mapPoints(data, width, height, padding)
  const lastX = pts[pts.length - 1].x
  return `${linePath} L ${lastX} ${height - padding} L ${padding} ${height - padding} Z`
}

/**
 * AnalyticsChartCard — frosted card with a smooth gradient area chart
 * and carousel dots for slide navigation, adapting to light and dark theme.
 */
export const AnalyticsChartCard: React.FC<AnalyticsChartCardProps> = ({ theme = 'light' }) => {
  const [activeSlide, setActiveSlide] = useState(1)
  const isDark = theme === 'dark'

  const svgW = 420
  const svgH = 180
  const pad = 24
  const data = chartDataSets[activeSlide]
  const gridLines = [0.25, 0.5, 0.75]

  return (
    <div
      className={`flex flex-col justify-between rounded-[36px] backdrop-blur-md p-6 min-h-[280px] transition-colors duration-300 ${
        isDark
          ? 'bg-slate-900/85 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.06)]'
      }`}
    >
      {/* Chart SVG */}
      <div className="flex-1 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${theme}-${activeSlide}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="w-full motion-reduce:transition-none"
          >
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto"
              role="img"
              aria-label="Analytics area chart"
            >
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={isDark ? '#38BDF8' : '#8B9CF6'}
                    stopOpacity={isDark ? 0.45 : 0.35}
                  />
                  <stop
                    offset="100%"
                    stopColor={isDark ? '#A855F7' : '#A78BFA'}
                    stopOpacity={0.02}
                  />
                </linearGradient>

                <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={isDark ? '#38BDF8' : '#8B9CF6'} />
                  <stop offset="100%" stopColor={isDark ? '#C084FC' : '#A78BFA'} />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {gridLines.map((ratio) => {
                const y = svgH - pad - ratio * (svgH - pad * 2)
                return (
                  <line
                    key={ratio}
                    x1={pad}
                    y1={y}
                    x2={svgW - pad}
                    y2={y}
                    stroke={isDark ? '#334155' : '#E2E8F0'}
                    strokeWidth="0.75"
                    strokeDasharray="4 4"
                  />
                )
              })}

              {/* Area fill */}
              <path
                d={buildAreaPath(data, svgW, svgH, pad)}
                fill="url(#chartGradient)"
              />

              {/* Curve line */}
              <path
                d={buildSmoothPath(data, svgW, svgH, pad)}
                fill="none"
                stroke="url(#lineGradient)"
                strokeWidth={isDark ? '2.8' : '2.5'}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={isDark ? 'filter drop-shadow-[0_0_6px_rgba(56,189,248,0.5)]' : ''}
              />

              {/* Month labels */}
              {monthLabels.map((label, i) => {
                const x = pad + i * ((svgW - pad * 2) / (monthLabels.length - 1))
                return (
                  <text
                    key={label}
                    x={x}
                    y={svgH - 4}
                    textAnchor="middle"
                    className={`text-[9px] font-sans ${isDark ? 'fill-slate-400' : 'fill-[#94A3B8]'}`}
                  >
                    {label}
                  </text>
                )
              })}
            </svg>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Carousel dots */}
      <div className="pt-3">
        <CarouselPaginationDots
          total={chartDataSets.length}
          activeIndex={activeSlide}
          onSelect={setActiveSlide}
          theme={theme}
        />
      </div>
    </div>
  )
}
