import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import type { ImageFile } from '@/components/ImagePreview'
import { Button } from '@/components/ui/button'
import { reduceImage } from '@/lib/image-reducer'
import { changeFileExtension } from '@/lib/image-converter'
import { deliverResults } from '@/lib/workspace'
import type { ApplyResult } from '@/lib/workspace'

interface ReduceActionsProps {
  images: Array<ImageFile>
  outputFormat: 'png' | 'webp'
  reduceWidth: number | null
  reduceHeight: number | null
  onClear: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
}

export function ReduceActions({
  images,
  outputFormat,
  reduceWidth,
  reduceHeight,
  onClear,
  onApply,
}: ReduceActionsProps) {
  const [isReducing, setIsReducing] = useState(false)

  const handleReduce = async () => {
    if (images.length === 0) return

    // Validate dimensions
    if (
      reduceWidth === null ||
      reduceHeight === null ||
      reduceWidth < 1 ||
      reduceHeight < 1
    ) {
      alert('Please set valid width and height for reduction.')
      return
    }

    setIsReducing(true)

    try {
      const processedFiles: Array<ApplyResult> = []

      for (const image of images) {
        const blob = await reduceImage(
          image.file,
          outputFormat,
          reduceWidth,
          reduceHeight,
        )
        const newFilename = changeFileExtension(image.file.name, outputFormat)
        processedFiles.push({ id: image.id, name: newFilename, blob })
      }

      await deliverResults(processedFiles, {
        zipName: 'reduced-images.zip',
        onApply,
        onClear,
      })
    } catch (error) {
      console.error('Reduction error:', error)
      alert('An error occurred during reduction. Please try again.')
    } finally {
      setIsReducing(false)
    }
  }

  const isValidDimensions =
    reduceWidth !== null &&
    reduceHeight !== null &&
    reduceWidth >= 1 &&
    reduceHeight >= 1

  return (
    <div className="flex gap-4">
      <Button
        onClick={handleReduce}
        disabled={isReducing || images.length === 0 || !isValidDimensions}
        size="lg"
        className="flex-1"
      >
        {isReducing ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Reducing...
          </>
        ) : (
          <>
            <Download className="mr-2 size-4" />
            {onApply ? 'Apply' : 'Reduce & Download'}{' '}
            {!onApply && images.length > 1 ? `(${images.length} files)` : ''}
          </>
        )}
      </Button>
      {onApply ? null : (
        <Button
          onClick={onClear}
          variant="outline"
          size="lg"
          disabled={isReducing || images.length === 0}
        >
          Clear
        </Button>
      )}
    </div>
  )
}
