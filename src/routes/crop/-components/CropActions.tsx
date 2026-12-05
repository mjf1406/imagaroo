import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import type { ImageFile } from '@/components/ImagePreview'
import type { CropOutputFormat } from '@/lib/image-cropper'
import { Button } from '@/components/ui/button'
import { autoCropImage } from '@/lib/image-cropper'
import { changeFileExtension } from '@/lib/image-converter'
import { deliverResults } from '@/lib/workspace'
import type { ApplyResult } from '@/lib/workspace'

interface CropActionsProps {
  images: Array<ImageFile>
  outputFormat: CropOutputFormat
  jpgBackgroundColor: string
  onClear: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
}

export function CropActions({
  images,
  outputFormat,
  jpgBackgroundColor,
  onClear,
  onApply,
}: CropActionsProps) {
  const [isCropping, setIsCropping] = useState(false)

  const handleCrop = async () => {
    if (images.length === 0) return

    setIsCropping(true)

    try {
      const croppedFiles: Array<ApplyResult> = []

      for (const image of images) {
        const blob = await autoCropImage(
          image.file,
          outputFormat,
          outputFormat === 'jpg' ? jpgBackgroundColor : undefined,
        )
        const newFilename = changeFileExtension(image.file.name, outputFormat)
        croppedFiles.push({ id: image.id, name: newFilename, blob })
      }

      await deliverResults(croppedFiles, {
        zipName: 'cropped-images.zip',
        onApply,
        onClear,
      })
    } catch (error) {
      console.error('Cropping error:', error)
      alert('An error occurred during cropping. Please try again.')
    } finally {
      setIsCropping(false)
    }
  }

  return (
    <div className="flex gap-4">
      <Button
        onClick={handleCrop}
        disabled={isCropping || images.length === 0}
        size="lg"
        className="flex-1"
      >
        {isCropping ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Cropping...
          </>
        ) : (
          <>
            <Download className="mr-2 size-4" />
            {onApply ? 'Apply' : 'Crop & Download'}{' '}
            {!onApply && images.length > 1 ? `(${images.length} files)` : ''}
          </>
        )}
      </Button>
      {onApply ? null : (
        <Button
          onClick={onClear}
          variant="outline"
          size="lg"
          disabled={isCropping || images.length === 0}
        >
          Clear
        </Button>
      )}
    </div>
  )
}
