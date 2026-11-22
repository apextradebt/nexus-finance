import React from 'react'

export type NavTab = 'dashboard' | 'inventory' | 'orders' | 'settings'

interface NavbarProps {
  title?: string
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
}

export const Navbar: React.FC<NavbarProps> = ({
  title = 'ERP Portal',
  activeTab,
  onSelectTab,
}) => {
  const tabs: { id: NavTab; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'orders', label: 'Orders' },
    { id: 'settings', label: 'Settings' },
  ]

  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md shadow-indigo-500/20">
              E
            </div>
            <span className="font-semibold text-lg text-white tracking-tight">{title}</span>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs px-2.5 py-1 rounded-md bg-indigo-950/60 text-indigo-400 border border-indigo-800/60 font-medium">
            TypeScript + Tailwind
          </span>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="md:hidden border-t border-slate-800 px-4 py-2 flex items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`px-3 py-1 text-xs rounded font-medium whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </header>
  )
}
