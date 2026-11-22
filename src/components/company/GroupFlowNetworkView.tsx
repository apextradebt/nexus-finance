import React from 'react'
import { motion } from 'framer-motion'
import { User, Zap } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'

interface GroupFlowNetworkViewProps {
  theme?: 'light' | 'dark'
  onSelectNode?: (nodeId: string) => void
}

export const GroupFlowNetworkView: React.FC<GroupFlowNetworkViewProps> = ({
  theme = 'light',
  onSelectNode
}) => {
  const { entities, activeEntity, setActiveEntityId, simulationAmount } = useCompany()
  const isDark = theme === 'dark'

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(val)
  }

  // Group entities
  const holding = entities.find((e) => e.type === 'Holding') || entities[0]
  const sasInfo = entities.find((e) => e.id === 'ent-sas-info') || entities[1]
  const sasHorlo = entities.find((e) => e.id === 'ent-sas-horlogerie') || entities[2]
  const sci = entities.find((e) => e.type === 'SCI') || entities[3]

  return (
    <div className="relative flex-1 rounded-3xl p-6 flex flex-col justify-between overflow-hidden">
      {/* Background Grid & Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="network-grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="currentColor" strokeWidth="0.5" className={isDark ? 'text-slate-700' : 'text-slate-300'} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#network-grid)" />
        </svg>
      </div>

      {/* SVG Animated Flow Lines Connecting the Nodes */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
        viewBox="0 0 800 500"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="flowGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* 1. SAS Informatique (bottom left: 160, 360) -> Holding Nexus (top center: 400, 100) */}
        <path
          d="M 220 340 C 220 200, 360 200, 380 140"
          fill="none"
          stroke="url(#flowGradient)"
          strokeWidth="2.5"
          strokeDasharray="6 6"
          className="animate-[dash_15s_linear_infinite]"
        />

        {/* 2. SAS Horlogerie (bottom center: 400, 360) -> Holding Nexus (top center: 400, 100) */}
        <path
          d="M 400 340 C 400 240, 400 200, 400 140"
          fill="none"
          stroke="url(#flowGradient)"
          strokeWidth="2.5"
          strokeDasharray="6 6"
        />

        {/* 3. Holding Nexus (top center: 400, 100) -> SCI Patrimoine (bottom right: 620, 360) */}
        <path
          d="M 420 140 C 460 200, 600 220, 600 340"
          fill="none"
          stroke="url(#flowGradient)"
          strokeWidth="2.5"
          strokeDasharray="6 6"
        />

        {/* 4. Holding Nexus -> Dirigeant Patron (top right: 680, 90) */}
        <path
          d="M 460 100 C 530 100, 600 90, 640 90"
          fill="none"
          stroke="#A78BFA"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
      </svg>

      {/* Nodes Container */}
      <div className="relative z-10 flex-1 flex flex-col justify-between py-2">
        {/* Top Row: Holding Nexus (Center) + Dirigeant Node (Right) */}
        <div className="flex items-center justify-between px-6 sm:px-12">
          {/* Client Input Pill Tag (Left) */}
          <div className="p-3 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 shadow-sm flex items-center gap-2 max-w-[200px]">
            <Zap size={16} className="text-amber-500 animate-pulse flex-shrink-0" />
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">Flux d'entrée client</p>
              <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                +{formatCurrency(simulationAmount)}
              </p>
            </div>
          </div>

          {/* Central Mother Holding Node */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            onClick={() => {
              setActiveEntityId(holding.id)
              onSelectNode?.(holding.id)
            }}
            className={`cursor-pointer p-5 rounded-[28px] border backdrop-blur-xl shadow-xl transition-all w-64 text-center ${
              activeEntity.id === holding.id
                ? 'ring-3 ring-amber-400 border-amber-300 shadow-amber-500/20'
                : ''
            } ${
              isDark
                ? 'bg-slate-900/90 border-slate-700 text-white'
                : 'bg-white/95 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-center gap-2 mb-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <h3 className="font-bold text-sm tracking-tight">{holding.name}</h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] font-bold border border-[#FDE68A]">
                Mère
              </span>
            </div>
            <p className="text-xl font-extrabold text-[#111827] dark:text-white my-1 font-mono">
              {formatCurrency(holding.revolutBalance)}
            </p>
            <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400">
              <span>IS : <strong>1.25%</strong> (Régime Mère-Fille)</span>
            </div>
          </motion.div>

          {/* Dirigeant / Patron Node */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            className={`p-4 rounded-[26px] border backdrop-blur-xl shadow-md w-48 text-center ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-white'
                : 'bg-white/90 border-slate-200 text-slate-800'
            }`}
          >
            <div className="w-8 h-8 mx-auto mb-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <User size={16} />
            </div>
            <h4 className="text-xs font-bold">Marc Delattre</h4>
            <p className="text-[10px] text-slate-400">Dirigeant Associé</p>
            <span className="inline-block mt-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
              Dividendes + Salaire
            </span>
          </motion.div>
        </div>

        {/* Dynamic Flow Badges in the Middle */}
        <div className="flex items-center justify-around px-8 my-6 text-[11px] font-semibold text-slate-500 dark:text-slate-400 pointer-events-none">
          <span className="px-3 py-1 rounded-full bg-[#E0E7FF] text-[#3730A3] dark:bg-indigo-950/80 dark:text-indigo-300 border border-[#C7D2FE] shadow-xs">
            ▲ Remontée dividendes 95% exonérés
          </span>
          <span className="px-3 py-1 rounded-full bg-[#D1FAE5] text-[#065F46] dark:bg-emerald-950/80 dark:text-emerald-300 border border-[#A7F3D0] shadow-xs">
            ▼ Réinvestissement & Comptes courants
          </span>
        </div>

        {/* Bottom Row: Filiales (SAS Informatique, SAS Horlogerie, SCI Patrimoine) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 px-4 sm:px-8">
          {/* SAS Informatique */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              setActiveEntityId(sasInfo.id)
              onSelectNode?.(sasInfo.id)
            }}
            className={`cursor-pointer p-4 rounded-3xl border backdrop-blur-xl shadow-lg transition-all ${
              activeEntity.id === sasInfo.id
                ? 'ring-3 ring-indigo-500 border-indigo-400'
                : ''
            } ${
              isDark
                ? 'bg-slate-900/85 border-slate-700 text-white'
                : 'bg-white/95 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-bold truncate">{sasInfo.name}</h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E0E7FF] text-[#3730A3] font-semibold border border-[#C7D2FE]">
                SAS
              </span>
            </div>
            <p className="text-lg font-extrabold text-[#111827] dark:text-white my-1 font-mono">
              {formatCurrency(sasInfo.revolutBalance)}
            </p>
            <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1 mt-1">
              <span>IS Standard : 25%</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Prestations IT</span>
            </div>
          </motion.div>

          {/* SAS Horlogerie */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              setActiveEntityId(sasHorlo.id)
              onSelectNode?.(sasHorlo.id)
            }}
            className={`cursor-pointer p-4 rounded-3xl border backdrop-blur-xl shadow-lg transition-all ${
              activeEntity.id === sasHorlo.id
                ? 'ring-3 ring-indigo-500 border-indigo-400'
                : ''
            } ${
              isDark
                ? 'bg-slate-900/85 border-slate-700 text-white'
                : 'bg-white/95 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-bold truncate">{sasHorlo.name}</h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E0E7FF] text-[#3730A3] font-semibold border border-[#C7D2FE]">
                SAS
              </span>
            </div>
            <p className="text-lg font-extrabold text-[#111827] dark:text-white my-1 font-mono">
              {formatCurrency(sasHorlo.revolutBalance)}
            </p>
            <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1 mt-1">
              <span>IS Standard : 25%</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Horlogerie</span>
            </div>
          </motion.div>

          {/* SCI Patrimoine */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              setActiveEntityId(sci.id)
              onSelectNode?.(sci.id)
            }}
            className={`cursor-pointer p-4 rounded-3xl border backdrop-blur-xl shadow-lg transition-all ${
              activeEntity.id === sci.id
                ? 'ring-3 ring-emerald-500 border-emerald-400'
                : ''
            } ${
              isDark
                ? 'bg-slate-900/85 border-slate-700 text-white'
                : 'bg-white/95 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-bold truncate">{sci.name}</h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D1FAE5] text-[#065F46] font-semibold border border-[#A7F3D0]">
                SCI
              </span>
            </div>
            <p className="text-lg font-extrabold text-[#111827] dark:text-white my-1 font-mono">
              {formatCurrency(sci.revolutBalance)}
            </p>
            <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1 mt-1">
              <span>Immobilier d exploitation</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Patrimoine</span>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
