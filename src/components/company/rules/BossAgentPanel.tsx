import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Loader2,
  Play,
  RefreshCw,
  Scale,
  Search,
  Square,
} from 'lucide-react'
import { getApiBaseUrl } from '../../../services/apiConfig'
import type {
  BossCategory,
  CrawlJobStatus,
  CrawlMode,
} from '../../../services/legalWatchApi'

interface BossAgentPanelProps {
  isDark: boolean
  categories: BossCategory[]
  status: CrawlJobStatus | null
  lastCrawlAt: string | null
  apiOffline: boolean
  onRetryConnection: () => Promise<void>
  onStartCrawl: (
    categoryIds: string[],
    maxPages: number,
    mode: CrawlMode,
    customQuery?: string
  ) => Promise<void>
  onStopCrawl: () => Promise<void>
}

export function BossAgentPanel({
  isDark,
  categories,
  status,
  lastCrawlAt,
  apiOffline,
  onRetryConnection,
  onStartCrawl,
  onStopCrawl,
}: BossAgentPanelProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    categories.slice(0, 3).map((c) => c.id)
  )
  const [mode, setMode] = useState<CrawlMode>('targeted')
  const [maxPages, setMaxPages] = useState<number>(40)
  const [customQuery, setCustomQuery] = useState('')

  // Keep selectedIds aligned if categories loaded from API differ
  useEffect(() => {
    const validIds = new Set(categories.map((c) => c.id))
    setSelectedIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id))
      return kept.length > 0 ? kept : categories.slice(0, 3).map((c) => c.id)
    })
  }, [categories])

  const isRunning = status?.state === 'running'
  const pisteNotConfigured = status?.configured === false && !apiOffline

  const toggleCategory = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  return (
    <div
      className={`mb-4 p-4 rounded-2xl border space-y-3 ${
        isDark
          ? 'bg-slate-800/70 border-slate-700/70'
          : 'bg-indigo-50/50 border-indigo-200/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale size={16} className="text-indigo-500" />
          <span className="text-xs font-bold">
            Veille Légifrance (API officielle PISTE · legifrance.gouv.fr)
          </span>
          {lastCrawlAt && (
            <span className="text-[10px] text-slate-400">
              Dernière synchro : {new Date(lastCrawlAt).toLocaleString('fr-FR')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Mode de recherche"
            value={mode}
            disabled={isRunning}
            onChange={(e) => setMode(e.target.value as CrawlMode)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] border outline-none ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <option value="targeted">Ciblé (5 articles / thème)</option>
            <option value="deep">Étendu (10 articles / thème)</option>
          </select>

          <select
            aria-label="Limite d'articles"
            value={maxPages}
            disabled={isRunning}
            onChange={(e) => setMaxPages(Number(e.target.value))}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] border outline-none ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <option value={20}>Rapide (20 articles)</option>
            <option value={40}>Standard (40 articles)</option>
            <option value={100}>Approfondi (100 articles)</option>
          </select>

          {isRunning ? (
            <button
              type="button"
              onClick={() => void onStopCrawl()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 cursor-pointer"
            >
              <Square size={12} />
              Arrêter
            </button>
          ) : (
            <button
              type="button"
              disabled={selectedIds.length === 0 || apiOffline}
              onClick={() =>
                void onStartCrawl(selectedIds, maxPages, mode, customQuery)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Play size={12} />
              Interroger Légifrance
            </button>
          )}
        </div>
      </div>

      {apiOffline && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-600 dark:text-amber-400">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={13} className="shrink-0" />
            <span>
              Impossible de joindre{' '}
              <code className="font-mono">{getApiBaseUrl()}/legal-watch</code>.
              Vérifiez que ERP-API est démarré.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void onRetryConnection()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 font-semibold cursor-pointer shrink-0"
          >
            <RefreshCw size={11} />
            Réessayer
          </button>
        </div>
      )}

      {pisteNotConfigured && (
        <div className="flex items-center gap-2 text-[11px] text-amber-600 dark:text-amber-400">
          <AlertCircle size={13} className="shrink-0" />
          <span>
            Ajoutez <code className="font-mono">PISTE_CLIENT_ID</code> et{' '}
            <code className="font-mono">PISTE_CLIENT_SECRET</code> dans{' '}
            <code className="font-mono">ERP-API/.env</code> (compte gratuit sur{' '}
            <strong>piste.gouv.fr</strong>) puis redémarrez ERP-API.
          </span>
        </div>
      )}

      {/* Optional keyword filter */}
      <div className="relative max-w-md">
        <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          type="text"
          disabled={isRunning}
          value={customQuery}
          onChange={(e) => setCustomQuery(e.target.value)}
          placeholder="Mots-clés optionnels (ex : allègements généraux, JEI, mère-fille...)"
          className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border outline-none focus:ring-2 focus:ring-indigo-500 ${
            isDark
              ? 'bg-slate-900 border-slate-700 text-white'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        />
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => {
          const active = selectedIds.includes(cat.id)
          return (
            <button
              key={cat.id}
              type="button"
              disabled={isRunning}
              onClick={() => toggleCategory(cat.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isDark
                    ? 'bg-slate-900/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          )
        })}
      </div>

      {/* Live Sync Progress */}
      {status && status.state !== 'idle' && (
        <div
          className={`p-3 rounded-xl text-[11px] flex flex-wrap items-center justify-between gap-2 ${
            isDark ? 'bg-slate-900/80 text-slate-300' : 'bg-white text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isRunning && (
              <Loader2
                size={13}
                className="animate-spin text-indigo-500 shrink-0"
              />
            )}
            <span className="truncate">
              {isRunning
                ? `Interrogation : ${status.currentCategory ?? '...'} (${status.currentUrl ?? ''})`
                : status.state === 'error'
                  ? `Erreur : ${status.error}`
                  : status.state === 'stopped'
                    ? 'Synchronisation interrompue.'
                    : 'Synchronisation terminée — les nouveaux articles sont dans « À valider ».'}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] shrink-0">
            <span>
              Articles : {status.pagesVisited}/{status.maxPages}
            </span>
            <span className="text-emerald-500 font-semibold">
              Détectés : {status.rulesDetected}
            </span>
            {status.pagesSkippedUnchanged > 0 && (
              <span className="text-slate-400">
                Inchangés : {status.pagesSkippedUnchanged}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
