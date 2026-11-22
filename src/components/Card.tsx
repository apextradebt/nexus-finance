import React from 'react'

interface CardProps {
  title: string
  description: string
  badge?: string
  icon?: string
}

export const Card: React.FC<CardProps> = ({ title, description, badge, icon }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition duration-200 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          {icon && <span className="text-2xl">{icon}</span>}
          {badge && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-950 text-indigo-400 border border-indigo-800/60">
              {badge}
            </span>
          )}
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
        <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  )
}
