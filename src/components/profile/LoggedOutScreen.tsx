import { LogIn, Shield } from 'lucide-react'

interface LoggedOutScreenProps {
  theme: 'light' | 'dark'
  onReconnect: () => void
}

export default function LoggedOutScreen({
  theme,
  onReconnect,
}: LoggedOutScreenProps) {
  const isDark = theme === 'dark'

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div
        className={`w-full max-w-md rounded-[32px] p-8 text-center backdrop-blur-xl ${
          isDark
            ? 'border border-slate-700/60 bg-slate-900/85 text-white shadow-[0_16px_48px_rgba(0,0,0,0.55)]'
            : 'border border-white/80 bg-white/90 text-slate-900 shadow-[0_16px_48px_rgba(15,23,42,0.12)]'
        }`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
          <Shield size={28} />
        </div>
        <h1 className="mt-4 text-xl font-bold">Session déconnectée</h1>
        <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Vous avez été déconnecté de Nexus Finance. Cliquez ci-dessous pour reprendre votre session.
        </p>
        <button
          type="button"
          onClick={onReconnect}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600"
        >
          <LogIn size={16} />
          Se reconnecter
        </button>
      </div>
    </div>
  )
}
