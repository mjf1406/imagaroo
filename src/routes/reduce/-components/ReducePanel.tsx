import { useEffect, useState } from 'react'

import { ReduceActions } from './ReduceActions'
import { ReduceControls } from './ReduceControls'
import { FileUploadArea } from '../../convert/-components/FileUploadArea'
import { ImagePreviewGrid } from '../../convert/-components/ImagePreviewGrid'
import { OutputFormatSelector } from '../../crop/-components/OutputFormatSelector'
import { useControllableImages } from '@/components/useControllableImages'
import type { ToolPanelProps } from '@/lib/workspace'

const SUPPORTED_FORMATS = ['webp', 'png', 'jpg', 'avif', 'ico']

export function ReducePanel({
  images: controlledImages,
  onFilesAdded,
  onRemove,
  onClear,
  onApply,
  onDirtyChange,
  hideUpload = false,
}: ToolPanelProps) {
  const { images, add, remove, clear } = useControllableImages({
    images: controlledImages,
    onFilesAdded,
    onRemove,
    onClear,
  })
  const [outputFormat, setOutputFormat] = useState<'png' | 'webp'>('webp')
  const [reduceWidth, setReduceWidth] = useState<number | null>(null)
  const [reduceHeight, setReduceHeight] = useState<number | null>(null)
  const [dimensionsLinked, setDimensionsLinked] = useState(true)

  useEffect(() => {
    onDirtyChange?.(false)
  }, [onDirtyChange])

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
            <OutputFormatSelector<'png' | 'webp'>
              value={outputFormat}
              onChange={setOutputFormat}
            />
            <ReduceControls
              images={images}
              width={reduceWidth}
              height={reduceHeight}
              dimensionsLinked={dimensionsLinked}
              onWidthChange={setReduceWidth}
              onHeightChange={setReduceHeight}
              onDimensionsLinkedChange={setDimensionsLinked}
            />
            <ReduceActions
              images={images}
              outputFormat={outputFormat}
              reduceWidth={reduceWidth}
              reduceHeight={reduceHeight}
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
            globalFormat={outputFormat}
            onRemove={remove}
            onFormatChange={() => {}}
            supportedFormats={SUPPORTED_FORMATS}
          />
        </div>
      )}
    </>
  )
}
