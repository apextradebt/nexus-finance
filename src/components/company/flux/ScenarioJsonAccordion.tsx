import React, { useRef, useState } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileJson,
  Upload,
} from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import {
  exportArborescenceToScenarioJson,
  parseAndHydrateScenarioJson,
} from '../../../engine'

interface ScenarioJsonAccordionProps {
  isDark: boolean
}

export const ScenarioJsonAccordion: React.FC<ScenarioJsonAccordionProps> = ({
  isDark,
}) => {
  const {
    arborescenceNodes,
    arborescenceEdges,
    entities,
    scenarioParams,
    fiscalRules,
    importScenarioGraph,
    pushToast,
  } = useCompany()

  const [isOpen, setIsOpen] = useState(false)
  const [rawJson, setRawJson] = useState('')
  const [testModeOnly, setTestModeOnly] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const readFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setError('Veuillez déposer un fichier au format .json.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setRawJson(String(reader.result ?? ''))
      setError(null)
      setWarnings([])
    }
    reader.onerror = () => setError('Impossible de lire le fichier sélectionné.')
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) readFile(file)
  }

  const handleImport = () => {
    if (!rawJson.trim()) {
      setError('Collez un JSON ou déposez un fichier .json avant d’importer.')
      return
    }
    const result = parseAndHydrateScenarioJson(rawJson, fiscalRules)
    if (!result.ok) {
      setError(result.error)
      setWarnings([])
      return
    }
    setError(null)
    setWarnings(result.warnings)
    importScenarioGraph(
      result.nodes,
      result.edges,
      result.scenarioParams,
      testModeOnly,
    )
  }

  const buildExport = () =>
    exportArborescenceToScenarioJson(
      arborescenceNodes,
      arborescenceEdges,
      entities,
      scenarioParams,
    )

  const handleExportCopy = async () => {
    const json = buildExport()
    setRawJson(json)
    setError(null)
    setWarnings([])
    try {
      await navigator.clipboard.writeText(json)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
      pushToast('info', 'JSON du graphe copié dans le presse-papiers')
    } catch {
      pushToast('info', 'JSON généré dans la zone de texte')
    }
  }

  const handleExportDownload = () => {
    const json = buildExport()
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nexus-scenario-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className={`pt-3 border-t ${
        isDark ? 'border-slate-800' : 'border-slate-100'
      }`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 py-1.5 text-left text-[11px] font-bold transition cursor-pointer ${
          isDark
            ? 'text-slate-300 hover:text-white'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <FileJson size={13} className="text-indigo-500" />
          <span>Importer / Exporter un scénario JSON</span>
        </span>
        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {isOpen && (
        <div className="mt-3 space-y-3">
          {/* Zone Drag & Drop */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border border-dashed p-3 text-center text-[11px] transition cursor-pointer ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500'
                : isDark
                  ? 'border-slate-700 bg-slate-950/40 text-slate-400 hover:border-slate-500'
                  : 'border-slate-300 bg-slate-50/80 text-slate-500 hover:border-indigo-400'
            }`}
          >
            <Upload size={14} className="mx-auto mb-1 text-indigo-500" />
            <p className="font-medium">Glisser-déposer un fichier .json</p>
            <p className="text-[10px] opacity-75">ou cliquer pour parcourir</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) readFile(file)
                e.target.value = ''
              }}
            />
          </div>

          {/* Zone de collage JSON */}
          <textarea
            rows={5}
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value)
              if (error) setError(null)
            }}
            placeholder='{"actors": [...], "ownerships": [...], "flows": [...]}'
            className={`w-full px-3 py-2 rounded-xl border font-mono text-[10px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isDark
                ? 'bg-slate-950/70 border-slate-700 text-slate-200 placeholder:text-slate-600'
                : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400'
            }`}
          />

          {/* Case à cocher Mode test uniquement */}
          <label className="flex items-start gap-2 text-[11px] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={testModeOnly}
              onChange={(e) => setTestModeOnly(e.target.checked)}
              className="mt-0.5 rounded accent-indigo-600"
            />
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
              Mode test uniquement (ne pas créer de dossiers Nextcloud)
            </span>
          </label>

          {/* Erreur / Avertissements */}
          {error && (
            <div className="rounded-xl p-2.5 text-[11px] border border-rose-500/40 bg-rose-500/10 text-rose-500 flex items-start gap-2">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="rounded-xl p-2.5 text-[10px] border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 space-y-1">
              {warnings.map((w, i) => (
                <p key={i}>• {w}</p>
              ))}
            </div>
          )}

          {/* Boutons Importer / Exporter */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={handleImport}
              className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
            >
              Importer la structure
            </button>

            <div className="grid grid-cols-[1fr_auto] gap-1.5">
              <button
                type="button"
                onClick={() => void handleExportCopy()}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copied ? 'Copié !' : 'Exporter le graphe en JSON'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportDownload}
                title="Télécharger le fichier .json"
                className={`p-1.5 rounded-xl border transition cursor-pointer ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                <Download size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
