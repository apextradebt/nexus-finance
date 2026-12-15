import React, { useRef, useState } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  useReactFlow,
  type EdgeProps,
} from '@xyflow/react'
import type { FlowEdgeType } from './graphHelpers'

function buildCustomCurvePath(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  mx: number,
  my: number,
  curveType: 'default' | 'smoothstep' | 'straight',
): string {
  if (curveType === 'straight') {
    return `M ${sx} ${sy} L ${mx} ${my} L ${tx} ${ty}`
  }
  if (curveType === 'smoothstep') {
    const isHoriz = Math.abs(tx - sx) >= Math.abs(ty - sy)
    return isHoriz
      ? `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${my} L ${mx} ${ty} L ${tx} ${ty}`
      : `M ${sx} ${sy} L ${sx} ${my} L ${mx} ${my} L ${tx} ${my} L ${tx} ${ty}`
  }
  // Courbe de Bézier quadratique passant exactement par (mx, my) à t = 0.5
  const cx = 2 * mx - 0.5 * (sx + tx)
  const cy = 2 * my - 0.5 * (sy + ty)
  return `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`
}

export const DraggableFlowEdge: React.FC<EdgeProps<FlowEdgeType>> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
  selected,
}) => {
  const { screenToFlowPosition } = useReactFlow()
  const [liveOffset, setLiveOffset] = useState<{ x: number; y: number } | null>(null)
  const didDragRef = useRef(false)

  const curveType = data?.curveType ?? 'default'
  const savedOffset = data?.labelOffset
  const activeOffset = liveOffset ?? savedOffset ?? { x: 0, y: 0 }
  const hasOffset = Math.abs(activeOffset.x) > 1 || Math.abs(activeOffset.y) > 1

  // Calcul du chemin par défaut et du centre naturel de la bulle
  let defaultPath: string
  let defaultLabelX: number
  let defaultLabelY: number

  if (curveType === 'smoothstep') {
    ;[defaultPath, defaultLabelX, defaultLabelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    })
  } else if (curveType === 'straight') {
    ;[defaultPath, defaultLabelX, defaultLabelY] = getStraightPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
    })
  } else {
    ;[defaultPath, defaultLabelX, defaultLabelY] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    })
  }

  const pillX = defaultLabelX + activeOffset.x
  const pillY = defaultLabelY + activeOffset.y

  const edgePath = hasOffset
    ? buildCustomCurvePath(
        sourceX,
        sourceY,
        targetX,
        targetY,
        pillX,
        pillY,
        curveType,
      )
    : defaultPath

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    didDragRef.current = false
    const startClientX = e.clientX
    const startClientY = e.clientY
    const startFlow = screenToFlowPosition({ x: e.clientX, y: e.clientY })
    const initialOffset = savedOffset ?? { x: 0, y: 0 }

    const handleMove = (moveEvent: PointerEvent) => {
      const dist = Math.hypot(
        moveEvent.clientX - startClientX,
        moveEvent.clientY - startClientY,
      )
      if (dist > 4) {
        didDragRef.current = true
      }
      if (!didDragRef.current) return
      const curFlow = screenToFlowPosition({
        x: moveEvent.clientX,
        y: moveEvent.clientY,
      })
      setLiveOffset({
        x: Math.round(initialOffset.x + (curFlow.x - startFlow.x)),
        y: Math.round(initialOffset.y + (curFlow.y - startFlow.y)),
      })
    }

    const handleUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      if (didDragRef.current) {
        const endFlow = screenToFlowPosition({
          x: upEvent.clientX,
          y: upEvent.clientY,
        })
        const finalOffset = {
          x: Math.round(initialOffset.x + (endFlow.x - startFlow.x)),
          y: Math.round(initialOffset.y + (endFlow.y - startFlow.y)),
        }
        setLiveOffset(null)
        data?.onLabelDragStop?.(id, finalOffset)
      }
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  const handlePillClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    if (didDragRef.current) {
      didDragRef.current = false
      return
    }
    data?.onPillClick?.(id)
  }

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    setLiveOffset(null)
    data?.onLabelDragStop?.(id, undefined)
  }

  const labelText = data?.displayLabel ?? ''
  const color = data?.color ?? '#6366F1'
  const isDark = Boolean(data?.isDark)

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
      {labelText && (
        <EdgeLabelRenderer>
          <div
            onPointerDown={handlePointerDown}
            onClick={handlePillClick}
            onDoubleClick={handleDoubleClick}
            title="Glisser pour déplacer la bulle et courber la flèche • Double-clic pour recentrer"
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${pillX}px, ${pillY}px)`,
              pointerEvents: 'all',
              borderColor: color,
            }}
            className={`nodrag nopan select-none px-2.5 py-1 rounded-xl border text-[11px] font-semibold shadow-xs cursor-grab active:cursor-grabbing transition-shadow ${
              selected ? 'ring-2 ring-indigo-500 shadow-md' : 'hover:shadow-md'
            } ${
              isDark
                ? 'bg-slate-900/95 text-slate-100'
                : 'bg-white/95 text-slate-800'
            }`}
          >
            {labelText}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

export const flowEdgeTypes = {
  draggableFlow: DraggableFlowEdge,
}
