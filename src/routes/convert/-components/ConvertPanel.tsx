import { useEffect, useRef, useState } from 'react'

import { BackgroundColorPicker } from './BackgroundColorPicker'
import { ConvertActions } from './ConvertActions'
import { FileUploadArea } from './FileUploadArea'
import { GlobalFormatSelector } from './GlobalFormatSelector'
import { ImagePreviewGrid } from './ImagePreviewGrid'
import { useControllableImages } from '@/components/useControllableImages'
import { getFileExtension, hasTransparency } from '@/lib/image-converter'
import type { ToolPanelProps } from '@/lib/workspace'

const SUPPORTED_FORMATS = ['webp', 'png', 'jpg']

/** Default output format for common uploads (webp→jpg, png/jpg→webp). */
function outputFormatForUpload(file: File): string | null {
  const ext = getFileExtension(file.name).toLowerCase()
  if (ext === 'webp') return 'jpg'
  if (ext === 'png') return 'webp'
  if (ext === 'jpg' || ext === 'jpeg') return 'webp'

  const type = file.type.toLowerCase()
  if (type === 'image/webp') return 'jpg'
  if (type === 'image/png') return 'webp'
  if (type === 'image/jpeg' || type === 'image/jpg') return 'webp'

  return null
}

export function ConvertPanel({
  images: controlledImages,
  onFilesAdded,
  onRemove,
  onFormatChange,
  onClear,
  onApply,
  onDirtyChange,
  hideUpload = false,
}: ToolPanelProps) {
  const { images, add, remove, setFormat, clear } = useControllableImages({
    images: controlledImages,
    onFilesAdded,
    onRemove,
    onFormatChange,
    onClear,
  })
  const [globalFormat, setGlobalFormat] = useState('webp')
  const [backgroundColor, setBackgroundColor] = useState('#ffffff')
  const [imagesWithTransparency, setImagesWithTransparency] = useState<
    Set<string>
  >(new Set())
  const seenIds = useRef(new Set<string>())

  useEffect(() => {
    onDirtyChange?.(false)
  }, [onDirtyChange])

  useEffect(() => {
    const fresh = images.filter((image) => !seenIds.current.has(image.id))
    if (fresh.length === 0) return
    fresh.forEach((image) => seenIds.current.add(image.id))

    const suggested = outputFormatForUpload(fresh[0].file)
    if (suggested) setGlobalFormat(suggested)

    let cancelled = false
    void (async () => {
      const found: Array<string> = []
      for (const image of fresh) {
        try {
          if (await hasTransparency(image.file)) found.push(image.id)
        } catch (error) {
          console.error('Error checking transparency:', error)
        }
      }
      if (cancelled || found.length === 0) return
      setImagesWithTransparency((prev) => {
        const next = new Set(prev)
        found.forEach((id) => next.add(id))
        return next
      })
    })()

    return () => {
      cancelled = true
    }
  }, [images])

  useEffect(() => {
    const ids = new Set(images.map((image) => image.id))
    setImagesWithTransparency((prev) => {
      let changed = false
      const next = new Set<string>()
      prev.forEach((id) => {
        if (ids.has(id)) next.add(id)
        else changed = true
      })
      return changed ? next : prev
    })
  }, [images])

  const shouldShowBackgroundColorPicker = () => {
    if (images.length === 0) return false

    const targetFormat = globalFormat.toLowerCase()
    if (targetFormat !== 'jpg' && targetFormat !== 'jpeg') return false

    for (const image of images) {
      const imageFormat = image.outputFormat ?? globalFormat
      if (
        (imageFormat === 'jpg' || imageFormat === 'jpeg') &&
        imagesWithTransparency.has(image.id)
      ) {
        const originalExt = getFileExtension(image.file.name).toLowerCase()
        if (originalExt === 'webp' || originalExt === 'png') {
          return true
        }
      }
    }

    return false
  }

  return (
    <>
      <div className="flex flex-col md:flex-row gap-6">
        {hideUpload ? null : (
          <div className="flex-1">
            <FileUploadArea onFilesAdded={add} />
          </div>
        )}
        <div className="md:w-80 md:shrink-0">
          <div className="space-y-4">
            <GlobalFormatSelector
              value={globalFormat}
              onChange={setGlobalFormat}
              supportedFormats={SUPPORTED_FORMATS}
            />
            {shouldShowBackgroundColorPicker() && (
              <BackgroundColorPicker
                value={backgroundColor}
                onChange={setBackgroundColor}
              />
            )}
            <ConvertActions
              images={images}
              globalFormat={globalFormat}
              backgroundColor={
                shouldShowBackgroundColorPicker() ? backgroundColor : undefined
              }
              onClear={clear}
              onApply={onApply}
            />
          </div>
        </div>
      </div>
      {images.length > 0 && (
        <div className="mt-6">
          <ImagePreviewGrid
            images={images}
            globalFormat={globalFormat}
            onRemove={remove}
            onFormatChange={setFormat}
            supportedFormats={SUPPORTED_FORMATS}
          />
        </div>
      )}
    </>
  )
}
