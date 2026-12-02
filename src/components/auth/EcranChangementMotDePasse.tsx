import { useState } from 'react'
import { Check, KeyRound, Loader2, LogOut } from 'lucide-react'
import { changerMotDePasse, deconnecter } from '../../services/session'

interface EcranChangementMotDePasseProps {
  theme: 'light' | 'dark'
  nomUtilisateur: string
}

export default function EcranChangementMotDePasse({
  theme,
  nomUtilisateur,
}: EcranChangementMotDePasseProps) {
  const isDark = theme === 'dark'
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  const champ = `w-full rounded-2xl border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'border-slate-700 bg-slate-950/60 text-white placeholder:text-slate-500'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
  }`

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enCours) return
    if (nouveauMotDePasse.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (nouveauMotDePasse !== confirmation) {
      setErreur('Les deux mots de passe ne correspondent pas.')
      return
    }

    setErreur(null)
    setEnCours(true)
    try {
      await changerMotDePasse(nouveauMotDePasse)
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur lors du changement de mot de passe.')
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div
        className={`w-full max-w-md rounded-[32px] p-8 backdrop-blur-xl ${
          isDark
            ? 'border border-slate-700/60 bg-slate-900/85 text-white shadow-[0_16px_48px_rgba(0,0,0,0.55)]'
            : 'border border-white/80 bg-white/90 text-slate-900 shadow-[0_16px_48px_rgba(15,23,42,0.12)]'
        }`}
      >
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
            <KeyRound size={26} />
          </div>
          <h1 className="mt-4 text-xl font-bold">Première connexion</h1>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Bienvenue <span className="font-semibold">{nomUtilisateur}</span>. Choisissez votre nouveau mot de passe personnel pour sécuriser votre compte.
          </p>
        </div>

        <form onSubmit={(e) => void soumettre(e)} className="mt-6 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Nouveau mot de passe (min. 8 caractères)</span>
            <input
              type="password"
              autoComplete="new-password"
              value={nouveauMotDePasse}
              onChange={(e) => setNouveauMotDePasse(e.target.value)}
              placeholder="Majuscule, chiffre et symbole recommandés"
              className={champ}
              autoFocus
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Confirmer le mot de passe</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              className={champ}
            />
          </label>

          {erreur && (
            <p
              role="alert"
              className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300"
            >
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={enCours || !nouveauMotDePasse || !confirmation}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {enCours ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Valider mon mot de passe
          </button>

          <button
            type="button"
            onClick={() => deconnecter()}
            className={`mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-medium transition cursor-pointer ${
              isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <LogOut size={13} />
            Se déconnecter
          </button>
        </form>
      </div>
    </div>
  )
}
