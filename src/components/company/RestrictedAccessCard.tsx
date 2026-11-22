import React from 'react'
import { motion } from 'framer-motion'
import { Lock, ShieldAlert, UserCheck } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'

interface RestrictedAccessCardProps {
  theme?: 'light' | 'dark'
}

export const RestrictedAccessCard: React.FC<RestrictedAccessCardProps> = ({ theme = 'light' }) => {
  const { setUserRole } = useCompany()
  const isDark = theme === 'dark'

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`max-w-lg w-full rounded-[36px] p-8 sm:p-10 text-center flex flex-col items-center border backdrop-blur-xl shadow-2xl transition-all ${
          isDark
            ? 'bg-slate-900/90 border-slate-700/60 text-white shadow-[0_16px_40px_rgba(0,0,0,0.6)]'
            : 'bg-white/95 border-slate-100 text-slate-800 shadow-[0_16px_40px_rgba(0,0,0,0.06)]'
        }`}
      >
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/50 flex items-center justify-center text-rose-500 mb-5 shadow-inner">
          <Lock size={28} strokeWidth={2} />
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-100/80 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40 mb-3 flex items-center gap-1.5">
          <ShieldAlert size={13} />
          Contrôle d'Accès par Rôle (RBAC)
        </span>

        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-2">
          Accès restreint
        </h2>

        <p className={`text-xs sm:text-sm leading-relaxed mb-6 max-w-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Cet espace est strictement réservé aux <strong>gérants</strong> et <strong>administrateurs</strong> des structures juridiques et financières du groupe.
        </p>

        {/* Demo role switch shortcut */}
        <div className={`p-4 rounded-2xl border w-full flex flex-col sm:flex-row items-center justify-between gap-3 ${
          isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200/80'
        }`}>
          <div className="text-left">
            <p className="text-xs font-semibold">Mode Démonstration</p>
            <p className="text-[11px] text-slate-400">Passez en vue Gérant pour tester l'écran</p>
          </div>
          <button
            type="button"
            onClick={() => setUserRole('GERANT')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition-all cursor-pointer shadow-md"
          >
            <UserCheck size={14} />
            <span>Activer Vue Gérant</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
