import { useEffect, useState } from 'react'

import { BackgroundRemovalAttribution } from './BackgroundRemovalAttribution'
import { BackgroundRemovedPreview } from './BackgroundRemovedPreview'
import { ModelSelector } from './ModelSelector'
import { OutputFormatSelector } from './OutputFormatSelector'
import { RemoveActions } from './RemoveActions'
import { useBackgroundRemovalSession } from './useBackgroundRemovalSession'
import { FileUploadArea } from '../../convert/-components/FileUploadArea'
import { ImagePreviewGrid } from '../../convert/-components/ImagePreviewGrid'
import { useControllableImages } from '@/components/useControllableImages'
import type { ToolPanelProps } from '@/lib/workspace'

const SUPPORTED_FORMATS = ['webp', 'png', 'jpg', 'avif', 'ico']

export function RemovePanel({
  images: controlledImages,
  selectedId,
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
  const session = useBackgroundRemovalSession(images.length > 0)

  useEffect(() => {
    onDirtyChange?.(false)
  }, [onDirtyChange])
  const previewImage =
    images.find((image) => image.id === selectedId) ?? images[0]

  return (
    <>
      <div className="flex flex-col md:flex-row gap-6">
        {hideUpload ? null : (
          <div className="flex-1">
            <FileUploadArea onFilesAdded={add} />
          </div>
        )}
        {previewImage && (
          <div className="md:w-80 md:shrink-0">
            <BackgroundRemovedPreview
              image={previewImage}
              outputFormat={outputFormat}
              modelId={session.modelId}
              crop={false}
            />
          </div>
        )}
        <div className="md:w-80 md:shrink-0">
          <div className="space-y-4">
            <OutputFormatSelector
              value={outputFormat}
              onChange={setOutputFormat}
            />
            <ModelSelector
              value={session.modelId}
              onChange={session.setModelId}
              qualityAvailability={session.qualityAvailability}
              capabilities={session.capabilities}
              runtime={session.runtime}
              progress={session.progress}
              error={session.error}
            />
            <RemoveActions
              images={images}
              outputFormat={outputFormat}
              modelId={session.modelId}
              onClear={clear}
              onApply={onApply}
            />
            <BackgroundRemovalAttribution />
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
