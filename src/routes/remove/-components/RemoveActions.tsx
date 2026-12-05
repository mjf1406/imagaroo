import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import type { ImageFile } from '@/components/ImagePreview'
import type {
  BackgroundRemovalModelId,
  BackgroundRemovalProgress,
} from '@/lib/background-removal'
import { Button } from '@/components/ui/button'
import { removeBg } from '@/lib/image-remove-bg'
import { changeFileExtension } from '@/lib/image-converter'
import { formatProgress } from '@/lib/background-removal'
import { deliverResults } from '@/lib/workspace'
import type { ApplyResult } from '@/lib/workspace'

interface RemoveActionsProps {
  images: Array<ImageFile>
  outputFormat: 'png' | 'webp'
  modelId: BackgroundRemovalModelId
  onClear: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
}

export function RemoveActions({
  images,
  outputFormat,
  modelId,
  onClear,
  onApply,
}: RemoveActionsProps) {
  const [isRemoving, setIsRemoving] = useState(false)
  const [progressLabel, setProgressLabel] = useState<string | null>(null)

  const handleRemoveBg = async () => {
    if (images.length === 0) return

    setIsRemoving(true)
    setProgressLabel(null)

    try {
      const processedFiles: Array<ApplyResult> = []

      for (const [index, image] of images.entries()) {
        const blob = await removeBg(image.file, outputFormat, {
          modelId,
          onProgress: (progress: BackgroundRemovalProgress) => {
            const fileLabel =
              images.length > 1 ? ` (${index + 1}/${images.length})` : ''
            setProgressLabel(`${formatProgress(progress)}${fileLabel}`)
          },
        })
        const newFilename = changeFileExtension(image.file.name, outputFormat)
        processedFiles.push({ id: image.id, name: newFilename, blob })
      }

      await deliverResults(processedFiles, {
        zipName: 'removed-background-images.zip',
        onApply,
        onClear,
      })
    } catch (error) {
      console.error('Background removal error:', error)
      alert('An error occurred during background removal. Please try again.')
    } finally {
      setIsRemoving(false)
      setProgressLabel(null)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-4">
        <Button
          onClick={handleRemoveBg}
          disabled={isRemoving || images.length === 0}
          size="lg"
          className="flex-1"
        >
          {isRemoving ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Removing...
            </>
          ) : (
            <>
              <Download className="mr-2 size-4" />
              {onApply ? 'Apply' : 'Remove & Download'}{' '}
              {!onApply && images.length > 1 ? `(${images.length} files)` : ''}
            </>
          )}
        </Button>
        {onApply ? null : (
          <Button
            onClick={onClear}
            variant="outline"
            size="lg"
            disabled={isRemoving || images.length === 0}
          >
            Clear
          </Button>
        )}
      </div>
      {progressLabel && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {progressLabel}
        </p>
      )}
    </div>
  )
}
