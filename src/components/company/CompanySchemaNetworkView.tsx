import React from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ConnectionMode,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Cloud,
  CloudOff,
  Loader2,
  Maximize2,
  Minimize2,
  Network,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { actorNodeTypes } from './graph/ActorNode'
import { flowEdgeTypes } from './graph/DraggableFlowEdge'
import { ActorEditModal } from './graph/ActorEditModal'
import { AddActorModal } from './graph/AddActorModal'
import { SchemaEdgeModal } from './graph/SchemaEdgeModal'
import { getMiniMapNodeColor } from './graph/graphHelpers'
import { useCompanySchemaGraph } from './graph/useCompanySchemaGraph'

interface CompanySchemaNetworkViewProps {
  theme?: 'light' | 'dark'
}

const CompanySchemaNetworkInner: React.FC<CompanySchemaNetworkViewProps> = ({
  theme = 'light',
}) => {
  const isDark = theme === 'dark'
  const {
    activeEntity,
    isLoading,
    syncStatus,
    isExpanded,
    setIsExpanded,
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    handleNodeDragStop,
    handleNodesDelete,
    handleEdgesDelete,
    isAddBlockOpen,
    setIsAddBlockOpen,
    handleAddBlock,
    editingNode,
    setEditingNodeId,
    handleSaveEditedNode,
    handleDeleteEditedNode,
    isEdgeModalOpen,
    editingEdgeId,
    initialEdgeConfig,
    openEdgeModalForConnection,
    openEdgeModalForEdit,
    closeEdgeModal,
    handleSaveEdge,
    handleDeleteEdge,
    handleResetSchema,
  } = useCompanySchemaGraph(isDark)

  if (!activeEntity) return null

  const containerClass = isExpanded
    ? 'fixed inset-4 z-50 flex flex-col rounded-3xl overflow-hidden border shadow-2xl'
    : 'relative flex flex-col rounded-3xl overflow-hidden border min-h-[540px] h-full'

  return (
    <div
      className={`${containerClass} transition-all duration-300 backdrop-blur-md ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
            <Network size={17} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold truncate">
              Schéma interactif — {activeEntity.name}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Diagramme propre à cette société • glissez les points bleus pour relier
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
            title="Sauvegardé automatiquement dans le dossier Nextcloud de cette société (.schema.json)"
          >
            {syncStatus === 'saving' ? (
              <>
                <Loader2 size={11} className="animate-spin text-indigo-500" />
                Sauvegarde...
              </>
            ) : syncStatus === 'saved' ? (
              <>
                <Cloud size={11} className="text-emerald-500" />
                Nextcloud
              </>
            ) : (
              <>
                <CloudOff size={11} className="text-amber-500" />
                Local
              </>
            )}
          </span>

          <button
            type="button"
            onClick={handleResetSchema}
            title="Réinitialiser le schéma de cette entreprise"
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <RotateCcw size={13} />
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            title={isExpanded ? 'Réduire' : 'Agrandir le schéma'}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>

          <button
            id="company-schema-add-block-btn"
            type="button"
            onClick={() => setIsAddBlockOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <Plus size={13} />
            <span>Ajouter un bloc</span>
          </button>
        </div>
      </div>

      {/* Canvas React Flow */}
      <div
        className={`relative flex-1 min-h-[460px] w-full ${
          isDark ? 'bg-slate-950' : 'bg-slate-50/80'
        }`}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 size={22} className="animate-spin text-indigo-500" />
            <span>Chargement du schéma de {activeEntity.name}...</span>
          </div>
        ) : (
          <ReactFlow
            key={activeEntity.id}
            nodes={nodes}
            edges={edges}
            nodeTypes={actorNodeTypes}
            edgeTypes={flowEdgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStop={handleNodeDragStop}
            onNodesDelete={handleNodesDelete}
            onEdgesDelete={handleEdgesDelete}
            onConnect={openEdgeModalForConnection}
            onEdgeClick={openEdgeModalForEdit}
            connectionMode={ConnectionMode.Loose}
            forceColorMode={isDark ? 'dark' : 'light'}
            fitView
            fitViewOptions={{ padding: 0.22 }}
            minZoom={0.35}
            maxZoom={2}
            deleteKeyCode={['Backspace', 'Delete']}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.1}
              color={isDark ? '#334155' : '#CBD5E1'}
            />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable nodeColor={getMiniMapNodeColor} />
            <Panel position="bottom-left">
              <div
                className={`px-2.5 py-1 rounded-xl text-[10px] font-medium border backdrop-blur-md ${
                  isDark
                    ? 'bg-slate-900/80 border-slate-700 text-slate-400'
                    : 'bg-white/85 border-slate-200 text-slate-500'
                }`}
              >
                Cliquez sur un lien pour le modifier • Suppr pour effacer
              </div>
            </Panel>
          </ReactFlow>
        )}
      </div>

      {isAddBlockOpen && (
        <AddActorModal
          mode="schema"
          title={`Nouveau bloc (${activeEntity.name})`}
          isDark={isDark}
          onSubmit={handleAddBlock}
          onClose={() => setIsAddBlockOpen(false)}
        />
      )}

      {editingNode && (
        <ActorEditModal
          key={editingNode.id}
          isDark={isDark}
          initialLabel={editingNode.data.label}
          initialBadge={editingNode.data.badge}
          initialAmount={editingNode.data.amount}
          initialSubtitle={editingNode.data.subtitle}
          showSubtitle
          amountLabel="Montant (€)"
          onSave={handleSaveEditedNode}
          onDelete={handleDeleteEditedNode}
          onClose={() => setEditingNodeId(null)}
        />
      )}

      {isEdgeModalOpen && (
        <SchemaEdgeModal
          key={editingEdgeId ?? 'new-edge'}
          isDark={isDark}
          isEditing={Boolean(editingEdgeId)}
          initialConfig={initialEdgeConfig}
          onSave={handleSaveEdge}
          onDelete={editingEdgeId ? handleDeleteEdge : undefined}
          onClose={closeEdgeModal}
        />
      )}
    </div>
  )
}

export const CompanySchemaNetworkView: React.FC<
  CompanySchemaNetworkViewProps
> = (props) => (
  <ReactFlowProvider>
    <CompanySchemaNetworkInner {...props} />
  </ReactFlowProvider>
)
