import { useState, type Dispatch, type SetStateAction } from 'react'
import { useCompany } from '../../../context/CompanyContext'
import type { EntityType, TaxRegime } from '../../../types/company'
import { optionsDeCreation } from '../../../data/structureTemplates'
import {
  serializeGraphEdges,
  serializeGraphNodes,
  type ActorNodeType,
  type FlowEdgeType,
} from './graphHelpers'
import type { ActorEditValues } from './ActorEditModal'
import type { AddActorSubmitPayload } from './AddActorModal'

interface UseGroupFlowActorActionsParams {
  isDark: boolean
  nodes: ActorNodeType[]
  edges: FlowEdgeType[]
  setNodes: Dispatch<SetStateAction<ActorNodeType[]>>
  setEdges: Dispatch<SetStateAction<FlowEdgeType[]>>
  editingNodeId: string | null
  setEditingNodeId: Dispatch<SetStateAction<string | null>>
  selectEntity: (id?: string) => void
}

export function useGroupFlowActorActions({
  isDark,
  nodes,
  edges,
  setNodes,
  setEdges,
  editingNodeId,
  setEditingNodeId,
  selectEntity,
}: UseGroupFlowActorActionsParams) {
  const { createEntity, persistArborescence, apiError } = useCompany()

  const [isAddActorOpen, setIsAddActorOpen] = useState(false)
  const [isCreatingActor, setIsCreatingActor] = useState(false)
  const [creationError, setCreationError] = useState<string | null>(null)

  const addLocalNode = (payload: AddActorSubmitPayload) => {
    const id = `actor-${Date.now()}`
    const newNode: ActorNodeType = {
      id,
      type: 'actor',
      position: {
        x: 240 + Math.round(Math.random() * 160),
        y: 170 + Math.round(Math.random() * 140),
      },
      data: {
        label: payload.name,
        category: payload.category,
        badge:
          payload.badge ||
          (payload.category === 'asset'
            ? 'SCI'
            : payload.category === 'person'
              ? 'Dirigeant'
              : 'SAS'),
        amount: payload.amount,
        isDark,
        onEdit: () => setEditingNodeId(id),
      },
    }
    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    persistArborescence(
      serializeGraphNodes(nextNodes),
      serializeGraphEdges(edges),
      undefined,
      true,
    )
    setCreationError(null)
    setIsAddActorOpen(false)
  }

  const handleAddActor = async (payload: AddActorSubmitPayload) => {
    setCreationError(null)
    setIsCreatingActor(true)
    try {
      if (payload.category === 'company' && payload.syncAsCompanyFolder) {
        const badgeUpper = payload.badge.toUpperCase()
        const resolvedType: EntityType = payload.modele
          ? payload.modele.type
          : badgeUpper === 'HOLDING'
            ? 'Holding'
            : badgeUpper === 'SCI'
              ? 'SCI'
              : badgeUpper === 'SARL'
                ? 'SARL'
                : badgeUpper === 'EURL'
                  ? 'EURL'
                  : 'SAS'

        const created = await createEntity(
          payload.name,
          resolvedType,
          'Dirigeant',
          payload.amount ?? 50000,
          payload.modele
            ? (payload.modele.taxRegime as TaxRegime)
            : resolvedType === 'Holding'
              ? 'IS - Régime Mère-Fille'
              : 'IS Standard',
          '',
          payload.amount ?? 20000,
          payload.modele?.accroche,
          optionsDeCreation(payload.modele, payload.excludedRules, payload.impactParams),
        )

        if (created) {
          const newNode: ActorNodeType = {
            id: created.id,
            type: 'actor',
            position: {
              x: 240 + Math.round(Math.random() * 160),
              y: 170 + Math.round(Math.random() * 140),
            },
            data: {
              label: created.name,
              category:
                created.type === 'Holding'
                  ? 'holding'
                  : created.type === 'SCI'
                    ? 'asset'
                    : created.type === 'Compte perso'
                      ? 'person'
                      : 'company',
              badge: payload.badge || created.type,
              amount: created.revolutBalance,
              entityId: created.id,
              isDark,
              isActive: true,
              onSelect: () => selectEntity(created.id),
              onEdit: () => setEditingNodeId(created.id),
            },
          }
          const nextNodes = [...nodes.filter((n) => n.id !== created.id), newNode]
          setNodes(nextNodes)
          persistArborescence(
            serializeGraphNodes(nextNodes),
            serializeGraphEdges(edges),
            undefined,
            true,
          )
          setIsAddActorOpen(false)
        } else {
          setCreationError(
            apiError
              ? `La société n'a pas pu être créée : ${apiError}`
              : "La société n'a pas pu être créée sur Nextcloud.",
          )
        }
      } else {
        addLocalNode(payload)
      }
    } finally {
      setIsCreatingActor(false)
    }
  }

  const handleSaveEditedNode = (values: ActorEditValues) => {
    if (!editingNodeId) return
    const nextNodes = nodes.map((n) =>
      n.id === editingNodeId
        ? {
            ...n,
            data: {
              ...n.data,
              label: values.label,
              badge: values.badge,
              amount: values.amount,
            },
          }
        : n,
    )
    setNodes(nextNodes)
    persistArborescence(
      serializeGraphNodes(nextNodes),
      serializeGraphEdges(edges),
      undefined,
      true,
    )
    setEditingNodeId(null)
  }

  const handleDeleteEditedNode = () => {
    if (!editingNodeId) return
    const nextNodes = nodes.filter((n) => n.id !== editingNodeId)
    const nextEdges = edges.filter(
      (e) => e.source !== editingNodeId && e.target !== editingNodeId,
    )
    setNodes(nextNodes)
    setEdges(nextEdges)
    persistArborescence(
      serializeGraphNodes(nextNodes),
      serializeGraphEdges(nextEdges),
      undefined,
      true,
    )
    setEditingNodeId(null)
  }

  return {
    isAddActorOpen,
    setIsAddActorOpen,
    isCreatingActor,
    creationError,
    setCreationError,
    handleAddActor,
    addLocalNode,
    handleSaveEditedNode,
    handleDeleteEditedNode,
  }
}
