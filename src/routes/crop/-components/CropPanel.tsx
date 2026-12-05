import { useCallback, useEffect, useState } from 'react'

import { CropActions } from './CropActions'
import { CropCanvas } from './CropCanvas'
import { CropModeToggle } from './CropModeToggle'
import { ManualCropActions } from './ManualCropActions'
import { ManualCropSizeControls } from './ManualCropSizeControls'
import { OutputFormatSelector } from './OutputFormatSelector'
import { FileUploadArea } from '../../convert/-components/FileUploadArea'
import { ImagePreviewGrid } from '../../convert/-components/ImagePreviewGrid'
import type { CropMode } from './CropModeToggle'
import type { ImageFile } from '@/components/ImagePreview'
import type { CropOutputFormat, CropRect } from '@/lib/image-cropper'
import { fullImageCropRect } from '@/lib/image-cropper'
import type { ToolPanelProps } from '@/lib/workspace'

const SUPPORTED_FORMATS = ['webp', 'png', 'jpg', 'avif', 'ico']

function createImageFile(file: File): ImageFile {
  return {
    id: `${Date.now()}-${Math.random()}`,
    file,
    preview: URL.createObjectURL(file),
    outputFormat: null,
  }
}

function syncImagesWithManualReplace(
  images: Array<ImageFile>,
  oldManualId: string | undefined,
  newImage: ImageFile,
): Array<ImageFile> {
  if (images.length === 0) return [newImage]
  if (oldManualId && images[0]?.id === oldManualId) {
    return [newImage, ...images.slice(1)]
  }
  if (oldManualId) {
    const idx = images.findIndex((img) => img.id === oldManualId)
    if (idx >= 0) {
      const next = [...images]
      next[idx] = newImage
      return next
    }
  }
  return [newImage, ...images]
}

function rectsDiffer(a: CropRect | null, b: CropRect | null) {
  if (!a || !b) return false
  return a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h
}

export function CropPanel({
  images: controlledImages,
  selectedId,
  onFilesAdded,
  onRemove,
  onClear,
  onApply,
  onReplaceImage,
  onDirtyChange,
  hideUpload = false,
}: ToolPanelProps) {
  const controlled = controlledImages !== undefined
  const [mode, setMode] = useState<CropMode>('auto')
  const [internalImages, setInternalImages] = useState<Array<ImageFile>>([])
  const [manualImage, setManualImage] = useState<ImageFile | null>(null)
  const [cropRect, setCropRect] = useState<CropRect | null>(null)
  const [baseRect, setBaseRect] = useState<CropRect | null>(null)
  const [outputFormat, setOutputFormat] = useState<CropOutputFormat>('webp')
  const [jpgBackgroundColor, setJpgBackgroundColor] = useState('#ffffff')

  const images = controlled ? controlledImages : internalImages
  const selected =
    images.find((image) => image.id === selectedId) ?? images[0] ?? null
  const activeManual = controlled
    ? mode === 'manual'
      ? selected
      : null
    : manualImage

  const manualPreview = activeManual?.preview ?? null

  useEffect(() => {
    if (!manualPreview) {
      setCropRect(null)
      setBaseRect(null)
      return
    }
    const img = new Image()
    img.onload = () => {
      const full = fullImageCropRect(img.naturalWidth, img.naturalHeight)
      setCropRect(full)
      setBaseRect(full)
    }
    img.onerror = () => {
      setCropRect(null)
      setBaseRect(null)
    }
    img.src = manualPreview
    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [manualPreview])

  useEffect(() => {
    const dirty = mode === 'manual' && rectsDiffer(cropRect, baseRect)
    onDirtyChange?.(dirty)
  }, [baseRect, cropRect, mode, onDirtyChange])

  const handleFilesAdded = (newImages: Array<ImageFile>) => {
    if (controlled) {
      onFilesAdded?.(newImages)
      return
    }
    setInternalImages((prev) => [...prev, ...newImages])
  }

  const handleRemove = (id: string) => {
    if (controlled) {
      onRemove?.(id)
      return
    }
    setInternalImages((prev) => {
      const image = prev.find((img) => img.id === id)
      if (image) URL.revokeObjectURL(image.preview)
      return prev.filter((img) => img.id !== id)
    })
  }

  const handleClear = () => {
    if (controlled) {
      onClear?.()
      return
    }
    const clearedIds = new Set(images.map((image) => image.id))
    const clearsManual = manualImage !== null && clearedIds.has(manualImage.id)
    images.forEach((image) => {
      URL.revokeObjectURL(image.preview)
    })
    setInternalImages([])
    if (clearsManual) {
      setManualImage(null)
      setCropRect(null)
      setBaseRect(null)
    }
  }

  const handleManualImage = useCallback(
    (file: File) => {
      if (controlled) {
        onReplaceImage?.(file)
        return
      }
      const newImage = createImageFile(file)
      const oldId = manualImage?.id
      if (manualImage) URL.revokeObjectURL(manualImage.preview)
      setManualImage(newImage)
      setInternalImages((current) =>
        syncImagesWithManualReplace(current, oldId, newImage),
      )
    },
    [controlled, manualImage, onReplaceImage],
  )

  const handleManualClear = useCallback(() => {
    if (controlled) {
      if (selected) onRemove?.(selected.id)
      return
    }
    if (!manualImage) return
    const id = manualImage.id
    URL.revokeObjectURL(manualImage.preview)
    setManualImage(null)
    setInternalImages((current) => current.filter((img) => img.id !== id))
    setCropRect(null)
    setBaseRect(null)
  }, [controlled, manualImage, onRemove, selected])

  const handleModeChange = useCallback(
    (nextMode: CropMode) => {
      if (nextMode === mode) return

      if (!controlled) {
        if (nextMode === 'manual') {
          if (images.length > 0) setManualImage(images[0])
        } else if (manualImage) {
          setInternalImages((prev) => {
            if (prev.some((img) => img.id === manualImage.id)) return prev
            if (prev.length === 0) return [manualImage]
            return [manualImage, ...prev]
          })
        }
      }

      setMode(nextMode)
    },
    [controlled, images, manualImage, mode],
  )

  return (
    <>
      <div className="flex flex-col md:flex-row gap-6">
        {mode === 'auto' ? (
          hideUpload ? null : (
            <div className="min-w-0 flex-1">
              <FileUploadArea onFilesAdded={handleFilesAdded} />
            </div>
          )
        ) : (
          <div className="min-w-0 flex-1">
            <CropCanvas
              image={activeManual}
              rect={cropRect}
              onRectChange={setCropRect}
              onImageReplace={handleManualImage}
            />
          </div>
        )}
        <div className="md:w-80 md:shrink-0">
          <div className="space-y-4">
            <CropModeToggle value={mode} onChange={handleModeChange} />
            <OutputFormatSelector<CropOutputFormat>
              value={outputFormat}
              onChange={setOutputFormat}
              formats={['webp', 'png', 'jpg']}
              jpgBackgroundColor={jpgBackgroundColor}
              onJpgBackgroundColorChange={setJpgBackgroundColor}
            />
            {mode === 'auto' ? (
              <CropActions
                images={images}
                outputFormat={outputFormat}
                jpgBackgroundColor={jpgBackgroundColor}
                onClear={handleClear}
                onApply={onApply}
              />
            ) : (
              <>
                <ManualCropSizeControls
                  image={activeManual}
                  cropRect={cropRect}
                  onRectChange={setCropRect}
                />
                <ManualCropActions
                  image={activeManual}
                  cropRect={cropRect}
                  outputFormat={outputFormat}
                  jpgBackgroundColor={jpgBackgroundColor}
                  onClear={handleManualClear}
                  onApply={onApply}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {mode === 'auto' && images.length > 0 && (
        <div className="mt-6">
          <ImagePreviewGrid
            images={images}
            globalFormat={outputFormat}
            onRemove={handleRemove}
            onFormatChange={() => {}}
            supportedFormats={SUPPORTED_FORMATS}
          />
        </div>
      )}
    </>
  )
}
