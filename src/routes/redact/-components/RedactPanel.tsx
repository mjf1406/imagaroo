import { useCallback, useEffect, useRef, useState } from 'react'

import { RedactActions } from './RedactActions'
import { RedactCanvas } from './RedactCanvas'
import { RedactControls } from './RedactControls'
import { RedactFacesPromo } from './RedactFacesPromo'
import type { ImageFile } from '@/components/ImagePreview'
import type {
  DetectionMode,
  NormBox,
  RedactOutputFormat,
  RedactRegion,
  RedactTarget,
} from '@/lib/face-redaction'
import {
  DEFAULT_REDACTION_PADDING,
  PEOPLE_DEFAULT_PADDING,
  formatProgress,
  getFaceRedactionClient,
} from '@/lib/face-redaction'
import type { ToolPanelProps } from '@/lib/workspace'

function regionId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function RedactPanel({
  images,
  selectedId,
  onReplaceImage,
  onApply,
  onDirtyChange,
}: ToolPanelProps) {
  const controlled = images !== undefined
  const externalImage =
    images?.find((item) => item.id === selectedId) ?? images?.[0] ?? null
  const [internalImage, setInternalImage] = useState<ImageFile | null>(null)
  const image = controlled ? externalImage : internalImage
  const [regions, setRegions] = useState<Array<RedactRegion>>([])
  const [past, setPast] = useState<Array<Array<RedactRegion>>>([])
  const [target, setTarget] = useState<RedactTarget>('faces')
  const [detectionMode, setDetectionMode] = useState<DetectionMode>('fast')
  const [padding, setPadding] = useState(DEFAULT_REDACTION_PADDING)
  const [color, setColor] = useState('#000000')
  const [outputFormat, setOutputFormat] = useState<RedactOutputFormat>('webp')
  const [imageSize, setImageSize] = useState<{
    width: number
    height: number
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const regionsRef = useRef(regions)
  const abortRef = useRef<AbortController | null>(null)
  const paddingTouchedRef = useRef(false)
  regionsRef.current = regions

  const commit = useCallback((next: Array<RedactRegion>) => {
    setPast((previous) => [...previous, regionsRef.current])
    setRegions(next)
  }, [])

  const resetMarks = useCallback(() => {
    abortRef.current?.abort()
    setRegions([])
    setPast([])
    setImageSize(null)
    setStatus(null)
    setError(null)
    setSummary(null)
    setBusy(false)
  }, [])

  const externalPreview = controlled ? (externalImage?.preview ?? null) : null

  useEffect(() => {
    if (!controlled) return
    resetMarks()
  }, [controlled, externalPreview, resetMarks])

  useEffect(() => {
    onDirtyChange?.(regions.length > 0)
  }, [onDirtyChange, regions.length])

  const handleImage = useCallback(
    (file: File) => {
      if (controlled) {
        onReplaceImage?.(file)
        return
      }
      abortRef.current?.abort()
      const id = regionId()
      const preview = URL.createObjectURL(file)
      setInternalImage((previous) => {
        if (previous) URL.revokeObjectURL(previous.preview)
        return { id, file, preview, outputFormat: null }
      })
      resetMarks()
    },
    [controlled, onReplaceImage, resetMarks],
  )

  const handleToggle = useCallback(
    (id: string) => {
      commit(
        regionsRef.current.map((region) =>
          region.id === id ? { ...region, redacted: !region.redacted } : region,
        ),
      )
    },
    [commit],
  )

  const handleAddBox = useCallback(
    (box: NormBox) => {
      commit([
        ...regionsRef.current,
        {
          id: regionId(),
          box,
          kps: [],
          score: null,
          source: 'manual',
          redacted: true,
        },
      ])
    },
    [commit],
  )

  const handleRedactAll = useCallback(() => {
    if (regionsRef.current.every((region) => region.redacted)) return
    commit(regionsRef.current.map((region) => ({ ...region, redacted: true })))
  }, [commit])

  const handleClearAll = useCallback(() => {
    if (regionsRef.current.length === 0) return
    commit([])
  }, [commit])

  const handleUndo = useCallback(() => {
    setPast((previous) => {
      if (previous.length === 0) return previous
      setRegions(previous[previous.length - 1])
      return previous.slice(0, -1)
    })
  }, [])

  const handleDetect = useCallback(async () => {
    if (!image) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setBusy(true)
    setError(null)
    setSummary(null)
    setStatus(target === 'faces' ? 'Finding faces' : 'Finding people')
    try {
      const bitmap = await createImageBitmap(image.file, {
        imageOrientation: 'from-image',
      })
      if (controller.signal.aborted) {
        bitmap.close()
        return
      }
      const result = await getFaceRedactionClient().detect(
        bitmap,
        { target, detectionMode },
        (progress) => {
          if (!controller.signal.aborted) {
            setStatus(formatProgress(progress, target))
          }
        },
        controller.signal,
      )
      if (controller.signal.aborted) return
      setImageSize({ width: result.width, height: result.height })
      commit(
        result.boxes.map((found) => ({
          id: regionId(),
          box: found.box,
          kps: found.kps,
          score: found.score,
          source: 'detector' as const,
          redacted: false,
        })),
      )
      const noun = target === 'faces' ? 'face' : 'person'
      const count = result.boxes.length
      const where =
        result.device === 'webgpu'
          ? 'Used the graphics chip on this device.'
          : 'Used the browser, without the graphics chip.'
      setSummary(
        count === 0
          ? `No ${noun === 'face' ? 'faces' : 'people'} found. Drag a box, or try another scan. ${where}`
          : `Found ${count} ${count === 1 ? noun : `${noun}s`}. Click a box to cover it. ${where}`,
      )
      setStatus(null)
    } catch (caught) {
      if (controller.signal.aborted) return
      const aborted =
        caught instanceof DOMException && caught.name === 'AbortError'
      if (aborted) return
      setStatus(null)
      setError(
        caught instanceof Error ? caught.message : 'Could not scan this photo',
      )
    } finally {
      if (abortRef.current === controller) setBusy(false)
    }
  }, [commit, detectionMode, image, target])

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <div className="min-w-0 flex-1">
        <RedactCanvas
          image={image}
          regions={regions}
          imageSize={imageSize}
          padding={padding}
          color={color}
          onImage={handleImage}
          onImageSize={setImageSize}
          onToggle={handleToggle}
          onAddBox={handleAddBox}
        />
      </div>
      <div className="space-y-4 md:w-80 md:shrink-0">
        <RedactControls
          target={target}
          onTargetChange={(next) => {
            setTarget(next)
            if (!paddingTouchedRef.current) {
              setPadding(
                next === 'people'
                  ? PEOPLE_DEFAULT_PADDING
                  : DEFAULT_REDACTION_PADDING,
              )
            }
          }}
          detectionMode={detectionMode}
          onDetectionModeChange={setDetectionMode}
          padding={padding}
          onPaddingChange={(next) => {
            paddingTouchedRef.current = true
            setPadding(next)
          }}
          color={color}
          onColorChange={setColor}
          outputFormat={outputFormat}
          onOutputFormatChange={setOutputFormat}
          disabled={busy}
        />
        <RedactActions
          image={image}
          regions={regions}
          padding={padding}
          color={color}
          outputFormat={outputFormat}
          busy={busy}
          canUndo={past.length > 0}
          status={status}
          error={error}
          summary={summary}
          onDetect={() => {
            void handleDetect()
          }}
          onRedactAll={handleRedactAll}
          onClearAll={handleClearAll}
          onUndo={handleUndo}
          onApply={onApply}
        />
        <RedactFacesPromo />
      </div>
    </div>
  )
}
