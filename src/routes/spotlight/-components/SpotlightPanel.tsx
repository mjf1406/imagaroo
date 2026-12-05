import { useCallback, useEffect, useRef, useState } from 'react'

import { SpotlightActions } from './SpotlightActions'
import { SpotlightCanvas } from './SpotlightCanvas'
import { SpotlightControls } from './SpotlightControls'
import type {
  SpotlightInteractionPayload,
  SpotlightSelection,
  SpotlightTool,
} from './SpotlightCanvas'
import type {
  SpotlightAnimationFormat,
  SpotlightOutputFormat,
} from './SpotlightControls'

import type { ImageFile } from '@/components/ImagePreview'
import type { MagnifierFrame } from '@/lib/image-magnifier'
import type {
  SpotlightEffect,
  SpotlightFocusArea,
  SpotlightShape,
  SpotlightShapeFillStyle,
  SpotlightShapeOutlineStyle,
} from '@/lib/image-spotlight'
import {
  clampSpotlightFillOpacityPct,
  clampSpotlightOutlineWidthPx,
} from '@/lib/image-spotlight'
import type { ToolPanelProps } from '@/lib/workspace'

type SpotlightSnapshot = {
  shapes: Array<SpotlightShape>
  magnifier: MagnifierFrame | null
}

function shapeListsEqual(
  a: Array<SpotlightShape>,
  b: Array<SpotlightShape>,
): boolean {
  if (a.length !== b.length) return false
  return JSON.stringify(a) === JSON.stringify(b)
}

function snapshotsEqual(a: SpotlightSnapshot, b: SpotlightSnapshot): boolean {
  return (
    shapeListsEqual(a.shapes, b.shapes) &&
    JSON.stringify(a.magnifier) === JSON.stringify(b.magnifier)
  )
}

export function SpotlightPanel({
  images,
  selectedId,
  onRemove,
  onReplaceImage,
  onApply,
  onDirtyChange,
}: ToolPanelProps) {
  const controlled = images !== undefined
  const externalImage =
    images?.find((item) => item.id === selectedId) ?? images?.[0] ?? null
  const [internalImage, setInternalImage] = useState<ImageFile | null>(null)
  const image = controlled ? externalImage : internalImage
  const [shapes, setShapes] = useState<Array<SpotlightShape>>([])
  const [magnifier, setMagnifier] = useState<MagnifierFrame | null>(null)
  const [past, setPast] = useState<Array<SpotlightSnapshot>>([])
  const pendingHistoryRef = useRef<SpotlightSnapshot | null>(null)

  const [selection, setSelection] = useState<SpotlightSelection>(null)
  const [tool, setTool] = useState<SpotlightTool>('rect')
  const [effect, setEffect] = useState<SpotlightEffect>('darken')
  const [darkenStrength, setDarkenStrength] = useState(60)
  const [blurStrength, setBlurStrength] = useState(12)
  const [focusArea, setFocusArea] = useState<SpotlightFocusArea>('inside')
  const [outputFormat, setOutputFormat] =
    useState<SpotlightOutputFormat>('webp')
  const [animationFormat, setAnimationFormat] =
    useState<SpotlightAnimationFormat>('mp4')
  const [transitionDurationSec, setTransitionDurationSec] = useState(2)
  const [holdDurationSec, setHoldDurationSec] = useState(1)
  const [jpgBackgroundColor, setJpgBackgroundColor] = useState('#ffffff')
  const [attachOutlineToNewShapes, setAttachOutlineToNewShapes] =
    useState(false)
  const [defaultOutlineColor, setDefaultOutlineColor] = useState('#000000')
  const [defaultOutlineWidthPx, setDefaultOutlineWidthPx] = useState(3)
  const [attachFillToNewShapes, setAttachFillToNewShapes] = useState(false)
  const [defaultFillColor, setDefaultFillColor] = useState('#2563eb')
  const [defaultFillOpacityPct, setDefaultFillOpacityPct] = useState(30)

  const selectedShapeId = selection?.kind === 'shape' ? selection.id : null

  const addOutlineToShape = useCallback(
    (shapeId: string) => {
      setShapes((prev) =>
        prev.map((s) => {
          if (s.id !== shapeId) return s
          if (s.outline) return s
          return {
            ...s,
            outline: {
              color: defaultOutlineColor,
              widthPx: clampSpotlightOutlineWidthPx(defaultOutlineWidthPx),
            },
          }
        }),
      )
    },
    [defaultOutlineColor, defaultOutlineWidthPx],
  )

  const removeOutlineFromShape = useCallback((shapeId: string) => {
    setShapes((prev) =>
      prev.map((s) => (s.id === shapeId ? { ...s, outline: undefined } : s)),
    )
  }, [])

  const patchShapeOutline = useCallback(
    (shapeId: string, patch: Partial<SpotlightShapeOutlineStyle>) => {
      setShapes((prev) =>
        prev.map((s) => {
          if (s.id !== shapeId) return s
          const w = clampSpotlightOutlineWidthPx(defaultOutlineWidthPx)
          const base: SpotlightShapeOutlineStyle = s.outline ?? {
            color: defaultOutlineColor,
            widthPx: w,
          }
          const next: SpotlightShapeOutlineStyle = {
            ...base,
            ...patch,
            widthPx:
              patch.widthPx !== undefined
                ? clampSpotlightOutlineWidthPx(patch.widthPx)
                : base.widthPx,
          }
          return { ...s, outline: next }
        }),
      )
    },
    [defaultOutlineColor, defaultOutlineWidthPx],
  )

  const addFillToShape = useCallback(
    (shapeId: string) => {
      setShapes((prev) =>
        prev.map((s) => {
          if (s.id !== shapeId) return s
          if (s.fill) return s
          return {
            ...s,
            fill: {
              color: defaultFillColor,
              opacityPct: clampSpotlightFillOpacityPct(defaultFillOpacityPct),
            },
          }
        }),
      )
    },
    [defaultFillColor, defaultFillOpacityPct],
  )

  const removeFillFromShape = useCallback((shapeId: string) => {
    setShapes((prev) =>
      prev.map((s) => (s.id === shapeId ? { ...s, fill: undefined } : s)),
    )
  }, [])

  const patchShapeFill = useCallback(
    (shapeId: string, patch: Partial<SpotlightShapeFillStyle>) => {
      setShapes((prev) =>
        prev.map((s) => {
          if (s.id !== shapeId) return s
          const base: SpotlightShapeFillStyle = s.fill ?? {
            color: defaultFillColor,
            opacityPct: clampSpotlightFillOpacityPct(defaultFillOpacityPct),
          }
          const next: SpotlightShapeFillStyle = {
            ...base,
            ...patch,
            opacityPct:
              patch.opacityPct !== undefined
                ? clampSpotlightFillOpacityPct(patch.opacityPct)
                : base.opacityPct,
          }
          return { ...s, fill: next }
        }),
      )
    },
    [defaultFillColor, defaultFillOpacityPct],
  )

  const patchSourceOutline = useCallback(
    (patch: Partial<MagnifierFrame['sourceOutline']>) => {
      setMagnifier((prev) => {
        if (!prev) return prev
        return { ...prev, sourceOutline: { ...prev.sourceOutline, ...patch } }
      })
    },
    [],
  )

  const patchInsetOutline = useCallback(
    (patch: Partial<MagnifierFrame['insetOutline']>) => {
      setMagnifier((prev) => {
        if (!prev) return prev
        return { ...prev, insetOutline: { ...prev.insetOutline, ...patch } }
      })
    },
    [],
  )

  const patchConnector = useCallback(
    (patch: Partial<MagnifierFrame['connector']>) => {
      setMagnifier((prev) => {
        if (!prev) return prev
        return { ...prev, connector: { ...prev.connector, ...patch } }
      })
    },
    [],
  )

  const setInsetBackgroundColor = useCallback((v: string) => {
    setMagnifier((prev) => {
      if (!prev) return prev
      return { ...prev, insetBackgroundColor: v }
    })
  }, [])

  const resetStrength = useCallback(() => {
    if (effect === 'darken') {
      setDarkenStrength(60)
    } else {
      setBlurStrength(12)
    }
  }, [effect])

  const onInteractionStart = useCallback(() => {
    pendingHistoryRef.current = {
      shapes: structuredClone(shapes),
      magnifier: structuredClone(magnifier),
    }
  }, [shapes, magnifier])

  const onInteractionEnd = useCallback(
    (payload: SpotlightInteractionPayload) => {
      const before = pendingHistoryRef.current
      pendingHistoryRef.current = null
      if (before === null) return
      if (!snapshotsEqual(before, payload)) {
        setPast((p) => [...p, before])
      }
    },
    [],
  )

  const externalPreview = controlled ? (externalImage?.preview ?? null) : null

  useEffect(() => {
    if (!controlled) return
    setShapes([])
    setMagnifier(null)
    setPast([])
    setSelection(null)
  }, [controlled, externalPreview])

  useEffect(() => {
    onDirtyChange?.(shapes.length > 0 || magnifier !== null)
  }, [magnifier, onDirtyChange, shapes.length])

  const handleImageFromFile = useCallback(
    (file: File) => {
      setShapes([])
      setMagnifier(null)
      setPast([])
      setSelection(null)
      if (controlled) {
        onReplaceImage?.(file)
        return
      }
      const id = `${Date.now()}-${Math.random()}`
      const preview = URL.createObjectURL(file)
      setInternalImage((prev) => {
        if (prev) URL.revokeObjectURL(prev.preview)
        return { id, file, preview, outputFormat: null }
      })
    },
    [controlled, onReplaceImage],
  )

  const handleClearShapes = useCallback(() => {
    setShapes([])
    setPast([])
    setSelection((s) => (s?.kind === 'shape' ? null : s))
  }, [])

  const handleClearMagnifier = useCallback(() => {
    setPast((p) => [
      ...p,
      {
        shapes: structuredClone(shapes),
        magnifier: structuredClone(magnifier),
      },
    ])
    setMagnifier(null)
    setSelection((s) => (s?.kind === 'magnifier' ? null : s))
  }, [shapes, magnifier])

  const handleClearAll = useCallback(() => {
    setShapes([])
    setMagnifier(null)
    setPast([])
    setSelection(null)
    if (controlled) {
      if (externalImage) onRemove?.(externalImage.id)
      return
    }
    setInternalImage((prev) => {
      if (prev) URL.revokeObjectURL(prev.preview)
      return null
    })
  }, [controlled, externalImage, onRemove])

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p
      const prev = p[p.length - 1]
      setShapes(prev.shapes)
      setMagnifier(prev.magnifier)
      setSelection(null)
      return p.slice(0, -1)
    })
  }, [])

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex-1 min-w-0">
        <SpotlightCanvas
          image={image}
          shapes={shapes}
          magnifier={magnifier}
          selection={selection}
          tool={tool}
          effect={effect}
          darkenStrength={darkenStrength}
          blurStrength={blurStrength}
          focusArea={focusArea}
          attachOutlineToNewShapes={attachOutlineToNewShapes}
          defaultOutlineColor={defaultOutlineColor}
          defaultOutlineWidthPx={defaultOutlineWidthPx}
          attachFillToNewShapes={attachFillToNewShapes}
          defaultFillColor={defaultFillColor}
          defaultFillOpacityPct={defaultFillOpacityPct}
          onShapesChange={setShapes}
          onMagnifierChange={setMagnifier}
          onSelectionChange={setSelection}
          onInteractionStart={onInteractionStart}
          onInteractionEnd={onInteractionEnd}
          onImageReplace={handleImageFromFile}
        />
      </div>
      <div className="md:w-80 md:shrink-0 space-y-4">
        <SpotlightControls
          tool={tool}
          onToolChange={setTool}
          effect={effect}
          onEffectChange={setEffect}
          darkenStrength={darkenStrength}
          onDarkenStrengthChange={setDarkenStrength}
          blurStrength={blurStrength}
          onBlurStrengthChange={setBlurStrength}
          focusArea={focusArea}
          onFocusAreaChange={setFocusArea}
          outputFormat={outputFormat}
          onOutputFormatChange={setOutputFormat}
          jpgBackgroundColor={jpgBackgroundColor}
          onJpgBackgroundColorChange={setJpgBackgroundColor}
          shapes={shapes}
          selectedId={selectedShapeId}
          magnifier={magnifier}
          onSourceOutlinePatch={patchSourceOutline}
          onInsetOutlinePatch={patchInsetOutline}
          onConnectorPatch={patchConnector}
          onInsetBackgroundColorChange={setInsetBackgroundColor}
          attachOutlineToNewShapes={attachOutlineToNewShapes}
          onAttachOutlineToNewShapesChange={setAttachOutlineToNewShapes}
          defaultOutlineColor={defaultOutlineColor}
          onDefaultOutlineColorChange={setDefaultOutlineColor}
          defaultOutlineWidthPx={defaultOutlineWidthPx}
          onDefaultOutlineWidthChange={setDefaultOutlineWidthPx}
          onShapeOutlinePatch={patchShapeOutline}
          onAddOutlineToShape={addOutlineToShape}
          onRemoveOutlineFromShape={removeOutlineFromShape}
          attachFillToNewShapes={attachFillToNewShapes}
          onAttachFillToNewShapesChange={setAttachFillToNewShapes}
          defaultFillColor={defaultFillColor}
          onDefaultFillColorChange={setDefaultFillColor}
          defaultFillOpacityPct={defaultFillOpacityPct}
          onDefaultFillOpacityPctChange={setDefaultFillOpacityPct}
          onShapeFillPatch={patchShapeFill}
          onAddFillToShape={addFillToShape}
          onRemoveFillFromShape={removeFillFromShape}
          onStrengthReset={resetStrength}
          animationFormat={animationFormat}
          onAnimationFormatChange={setAnimationFormat}
          transitionDurationSec={transitionDurationSec}
          onTransitionDurationSecChange={setTransitionDurationSec}
          holdDurationSec={holdDurationSec}
          onHoldDurationSecChange={setHoldDurationSec}
        />
        <SpotlightActions
          image={image}
          shapes={shapes}
          magnifier={magnifier}
          effect={effect}
          darkenStrength={darkenStrength}
          blurStrength={blurStrength}
          focusArea={focusArea}
          outputFormat={outputFormat}
          jpgBackgroundColor={jpgBackgroundColor}
          animationFormat={animationFormat}
          transitionDurationSec={transitionDurationSec}
          holdDurationSec={holdDurationSec}
          canUndo={past.length > 0}
          onUndo={handleUndo}
          onClearShapes={handleClearShapes}
          onClearMagnifier={handleClearMagnifier}
          onClearAll={handleClearAll}
          onApply={onApply}
        />
      </div>
    </div>
  )
}
