import { useCallback, useState } from 'react'

import type { ImageFile } from '@/components/ImagePreview'

type ControllableImageProps = {
  images?: Array<ImageFile>
  onFilesAdded?: (images: Array<ImageFile>) => void
  onRemove?: (id: string) => void
  onFormatChange?: (id: string, format: string | null) => void
  onClear?: () => void
}

export function useControllableImages({
  images: controlledImages,
  onFilesAdded,
  onRemove,
  onFormatChange,
  onClear,
}: ControllableImageProps) {
  const [internal, setInternal] = useState<Array<ImageFile>>([])
  const controlled = controlledImages !== undefined
  const images = controlled ? controlledImages : internal

  const add = useCallback(
    (newImages: Array<ImageFile>) => {
      if (controlled) {
        onFilesAdded?.(newImages)
        return
      }
      setInternal((prev) => [...prev, ...newImages])
    },
    [controlled, onFilesAdded],
  )

  const remove = useCallback(
    (id: string) => {
      if (controlled) {
        onRemove?.(id)
        return
      }
      setInternal((prev) => {
        const image = prev.find((item) => item.id === id)
        if (image) URL.revokeObjectURL(image.preview)
        return prev.filter((item) => item.id !== id)
      })
    },
    [controlled, onRemove],
  )

  const setFormat = useCallback(
    (id: string, format: string | null) => {
      if (controlled) {
        onFormatChange?.(id, format)
        return
      }
      setInternal((prev) =>
        prev.map((image) =>
          image.id === id ? { ...image, outputFormat: format } : image,
        ),
      )
    },
    [controlled, onFormatChange],
  )

  const clear = useCallback(() => {
    if (controlled) {
      onClear?.()
      return
    }
    setInternal((prev) => {
      prev.forEach((image) => URL.revokeObjectURL(image.preview))
      return []
    })
  }, [controlled, onClear])

  return { images, controlled, add, remove, setFormat, clear }
}
