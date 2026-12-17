import { Loader2, LogIn, Server, Shield } from 'lucide-react';
import { useState } from 'react';
import { getApiBaseUrl, setApiBaseUrl, testApiConnection } from '../../lib/api/apiConfig';
import { useLoginMutation } from '../../lib/api/hooks/mutations/useLoginMutation';
import { authMutations } from '../../lib/api/mutations/auth.mutations';
import type { LoginRequestPayload } from '../../lib/api/types/auth.payload.types';

interface EcranConnexionProps {
  theme: 'light' | 'dark';
  /** Message affiché au-dessus du formulaire (session expirée, déconnexion…). */
  message?: string | null;
}

/** Connexion avec un compte Nextcloud. Les comptes sont créés par un administrateur dans Nextcloud. */
export default function EcranConnexion({ theme, message }: EcranConnexionProps) {
  const isDark = theme === 'dark';
  const [identifiant, setIdentifiant] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const [adresse, setAdresse] = useState(getApiBaseUrl());
  const [editionAdresse, setEditionAdresse] = useState(false);
  const [etatAdresse, setEtatAdresse] = useState<string | null>(null);

  const { mutateAsync: loginMutation, isPending: isLoginPending } = useLoginMutation();

  const champ = `w-full rounded-2xl border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500 ${
    isDark ? 'border-slate-700 bg-slate-950/60 text-white placeholder:text-slate-500' : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
  }`;

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifiant.trim() || !motDePasse || isLoginPending) return;
    setErreur(null);
    try {
      const payload: LoginRequestPayload = {
        identifiant: identifiant.trim(),
        motDePasse: motDePasse,
      };
      await loginMutation(payload);
      // La session est enregistrée : l'application s'affiche automatiquement
    } catch (err) {
      setErreur(authMutations.login.meta.errorMessage(err));
      setMotDePasse('');
    }
  };

  const enregistrerAdresse = async () => {
    setEtatAdresse('Test en cours…');
    try {
      const url = setApiBaseUrl(adresse);
      setAdresse(url);
      const test = await testApiConnection(url);
      setEtatAdresse(test.ok ? `Serveur joignable (${test.latencyMs} ms)` : `Serveur injoignable : ${test.error ?? 'erreur'}`);
      if (test.ok) setEditionAdresse(false);
    } catch (err) {
      setEtatAdresse(err instanceof Error ? err.message : 'Adresse invalide');
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div
        className={`w-full max-w-md rounded-[32px] p-8 backdrop-blur-xl ${
          isDark
            ? 'border border-slate-700/60 bg-slate-900/85 text-white shadow-[0_16px_48px_rgba(0,0,0,0.55)]'
            : 'border border-white/80 bg-white/90 text-slate-900 shadow-[0_16px_48px_rgba(15,23,42,0.12)]'
        }`}>
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500">
            <Shield size={28} />
          </div>
          <h1 className="mt-4 text-xl font-bold">Connexion à Nexus Finance</h1>
          <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Utilisez votre compte Nextcloud.</p>
        </div>

        {message && <p className="mt-5 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">{message}</p>}

        <form onSubmit={(e) => void soumettre(e)} className="mt-6 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Identifiant</span>
            <input
              id="connexion-identifiant"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
              className={champ}
              autoFocus
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Mot de passe</span>
            <input
              id="connexion-mot-de-passe"
              type="password"
              autoComplete="current-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className={champ}
            />
          </label>

          {erreur && (
            <p role="alert" className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoginPending || !identifiant.trim() || !motDePasse}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60">
            {isLoginPending ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
            Se connecter
          </button>
        </form>

        <div className={`mt-6 border-t pt-4 text-xs ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
          {editionAdresse ? (
            <div className="flex flex-col gap-2">
              <span className="font-semibold">Adresse du serveur</span>
              <input
                id="connexion-adresse-api"
                type="url"
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                className={champ}
                placeholder="https://mon-erp.duckdns.org/api"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void enregistrerAdresse()}
                  className="rounded-xl bg-slate-900 px-3 py-2 font-semibold text-white dark:bg-white dark:text-slate-900">
                  Enregistrer
                </button>
                <button type="button" onClick={() => setEditionAdresse(false)} className="rounded-xl px-3 py-2 font-semibold">
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-1.5">
                <Server size={13} className="shrink-0" />
                <span className="break-all">{getApiBaseUrl()}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setAdresse(getApiBaseUrl());
                  setEtatAdresse(null);
                  setEditionAdresse(true);
                }}
                className="shrink-0 font-semibold text-indigo-500 hover:text-indigo-600">
                Modifier
              </button>
            </div>
          )}
          {etatAdresse && <p className="mt-2">{etatAdresse}</p>}
        </div>
      </div>
    </div>
  );
}
