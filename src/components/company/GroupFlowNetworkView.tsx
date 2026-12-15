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
  Loader2,
  Map as MapIcon,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { FlowLinkModal } from './flux/FlowLinkModal'
import { actorNodeTypes } from './graph/ActorNode'
import { flowEdgeTypes } from './graph/DraggableFlowEdge'
import { ActorEditModal } from './graph/ActorEditModal'
import { AddActorModal } from './graph/AddActorModal'
import {
  getMiniMapNodeColor,
  serializeGraphEdges,
  serializeGraphNodes,
} from './graph/graphHelpers'
import { useGroupFlowGraph } from './graph/useGroupFlowGraph'

interface GroupFlowNetworkViewProps {
  theme?: 'light' | 'dark'
  onSelectNode?: (nodeId: string) => void
}

const GroupFlowNetworkInner: React.FC<GroupFlowNetworkViewProps> = ({
  theme = 'light',
  onSelectNode,
}) => {
  const isDark = theme === 'dark'
  const {
    entities,
    fiscalRules,
    scenarioParams,
    isSimulation,
    isSavingArborescence,
    resetArborescence,
    showMiniMap,
    setShowMiniMap,
    nodes,
    edges,
    displayGraph,
    handleNodesChange,
    onEdgesChange,
    handleNodeDragStop,
    handleNodesDelete,
    handleEdgesDelete,
    handleConnect,
    handleReconnect,
    handleEdgeClick,
    modalLinkContext,
    editingEdgeId,
    handleSaveLinkModal,
    handleDeleteEdge,
    closeEdgeModal,
    isAddActorOpen,
    setIsAddActorOpen,
    isCreatingActor,
    creationError,
    setCreationError,
    handleAddActor,
    addLocalNode,
    editingNode,
    setEditingNodeId,
    handleSaveEditedNode,
    handleDeleteEditedNode,
  } = useGroupFlowGraph({ isDark, onSelectNode })

  return (
    <div
      className={`relative flex-1 min-h-[460px] lg:min-h-0 h-full w-full rounded-3xl overflow-hidden border ${
        isDark
          ? 'bg-slate-950 border-slate-800'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <ReactFlow
        nodes={displayGraph.nodes}
        edges={displayGraph.edges}
        nodeTypes={actorNodeTypes}
        edgeTypes={flowEdgeTypes}
        nodesConnectable={!isSimulation}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onConnect={handleConnect}
        edgesReconnectable
        reconnectRadius={22}
        onReconnect={handleReconnect}
        onEdgeClick={handleEdgeClick}
        connectionMode={ConnectionMode.Loose}
        forceColorMode={isDark ? 'dark' : 'light'}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        minZoom={0.3}
        maxZoom={2}
        deleteKeyCode={isSimulation ? null : ['Backspace', 'Delete']}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.1}
          color={isDark ? '#334155' : '#CBD5E1'}
        />

        <Controls showInteractive={false} />

        {showMiniMap && (
          <MiniMap
            pannable
            zoomable
            style={{ marginBottom: 24, width: 150, height: 100 }}
            nodeColor={getMiniMapNodeColor}
          />
        )}

        <Panel position="top-right" className="flex items-center gap-1.5">
          <div
            className={`p-2 rounded-xl border backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/85 border-slate-700 text-slate-300'
                : 'bg-white/90 border-slate-200 text-slate-600'
            }`}
            title={
              isSavingArborescence
                ? 'Sauvegarde Nextcloud en cours...'
                : 'Synchronisé avec Nextcloud'
            }
          >
            {isSavingArborescence ? (
              <Loader2 size={14} className="animate-spin text-indigo-500" />
            ) : (
              <Cloud size={14} className="text-emerald-500" />
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMiniMap((v) => !v)}
            title={showMiniMap ? 'Masquer la carte' : 'Afficher la carte'}
            className={`p-2 rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
              showMiniMap
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : isDark
                  ? 'bg-slate-900/85 border-slate-700 text-slate-300 hover:text-white'
                  : 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapIcon size={14} />
          </button>

          {!isSimulation && (
            <>
              <button
                type="button"
                onClick={resetArborescence}
                title="Réinitialiser l'arborescence"
                className={`p-2 rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-slate-900/85 border-slate-700 text-slate-300 hover:text-white'
                    : 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                <RotateCcw size={14} />
              </button>

              <button
                id="arborescence-add-actor-btn"
                type="button"
                onClick={() => {
                  setCreationError(null)
                  setIsAddActorOpen(true)
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
              >
                <Plus size={14} />
                Acteur
              </button>
            </>
          )}
        </Panel>

        {isSimulation && (
          <Panel position="top-left">
            <div
              className={`px-3 py-1.5 rounded-xl text-[11px] font-medium border backdrop-blur-md ${
                isDark
                  ? 'bg-slate-900/80 border-slate-700 text-slate-300'
                  : 'bg-white/85 border-slate-200 text-slate-600'
              }`}
            >
              Cliquez sur une flèche ou un acteur pour inspecter le calcul
            </div>
          </Panel>
        )}
      </ReactFlow>

      {modalLinkContext && (
        <FlowLinkModal
          isDark={isDark}
          sourceNode={modalLinkContext.sourceNode}
          targetNode={modalLinkContext.targetNode}
          initialEdge={modalLinkContext.initialEdge}
          arborescenceNodes={serializeGraphNodes(nodes)}
          arborescenceEdges={serializeGraphEdges(edges)}
          entities={entities}
          fiscalRules={fiscalRules}
          scenarioParams={scenarioParams}
          onSave={handleSaveLinkModal}
          onDelete={editingEdgeId ? handleDeleteEdge : undefined}
          onClose={closeEdgeModal}
        />
      )}

      {isAddActorOpen && (
        <AddActorModal
          mode="group"
          title="Nouvel acteur"
          isDark={isDark}
          isSubmitting={isCreatingActor}
          errorMessage={creationError}
          onSubmit={handleAddActor}
          onFallbackLocal={addLocalNode}
          onClose={() => setIsAddActorOpen(false)}
        />
      )}

      {editingNode && (
        <ActorEditModal
          key={editingNode.id}
          isDark={isDark}
          initialLabel={editingNode.data.label}
          initialBadge={editingNode.data.badge}
          initialAmount={editingNode.data.amount}
          amountLabel="Solde (€)"
          onSave={handleSaveEditedNode}
          onDelete={handleDeleteEditedNode}
          onClose={() => setEditingNodeId(null)}
        />
      )}
    </div>
  )
}

export const GroupFlowNetworkView: React.FC<GroupFlowNetworkViewProps> = (
  props,
) => (
  <ReactFlowProvider>
    <GroupFlowNetworkInner {...props} />
  </ReactFlowProvider>
)
