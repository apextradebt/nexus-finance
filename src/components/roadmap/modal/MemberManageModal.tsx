import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Users, Check } from 'lucide-react'
import { useRoadmap } from '../../../context/RoadmapContext'
import type { TeamMember } from '../../../types/roadmap'

interface MemberManageModalProps {
  theme?: 'light' | 'dark'
}

export const MemberManageModal: React.FC<MemberManageModalProps> = ({ theme = 'light' }) => {
  const {
    isManageMembersOpen,
    setIsManageMembersOpen,
    activeProject,
    teamMembers,
    toggleProjectMember
  } = useRoadmap()

  const isDark = theme === 'dark'

  if (!isManageMembersOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className={`w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border backdrop-blur-xl ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/70 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-800'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Users size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold">Équipe du projet</h2>
                <p className="text-[11px] text-slate-400">{activeProject.name}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsManageMembersOpen(false)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Members List */}
          <div className="py-4 space-y-2">
            {teamMembers.map((member: TeamMember) => {
              const isAssigned = activeProject.teamMemberIds.includes(member.id)
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => toggleProjectMember(activeProject.id, member.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl text-left transition-all cursor-pointer ${
                    isAssigned
                      ? isDark
                        ? 'bg-slate-800/90 text-white border border-slate-700'
                        : 'bg-indigo-50/70 text-indigo-950 border border-indigo-100 font-medium'
                      : isDark
                      ? 'text-slate-400 hover:bg-slate-800/40'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-9 h-9 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-xs font-bold">{member.name}</p>
                      <p className="text-[11px] text-slate-400">{member.role}</p>
                    </div>
                  </div>

                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs transition-colors ${
                      isAssigned
                        ? 'bg-[#111827] text-white dark:bg-white dark:text-slate-900'
                        : 'border border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isAssigned && <Check size={12} strokeWidth={2.5} />}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={() => setIsManageMembersOpen(false)}
              className="px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black cursor-pointer shadow-md"
            >
              Terminé
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
