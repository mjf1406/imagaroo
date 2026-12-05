import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import type { ImageFile } from '@/components/ImagePreview'
import type { CropOutputFormat, CropRect } from '@/lib/image-cropper'
import { Button } from '@/components/ui/button'
import { cropImageToRect } from '@/lib/image-cropper'
import { changeFileExtension } from '@/lib/image-converter'
import { deliverResults } from '@/lib/workspace'
import type { ApplyResult } from '@/lib/workspace'

interface ManualCropActionsProps {
  image: ImageFile | null
  cropRect: CropRect | null
  outputFormat: CropOutputFormat
  jpgBackgroundColor: string
  onClear: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
}

export function ManualCropActions({
  image,
  cropRect,
  outputFormat,
  jpgBackgroundColor,
  onClear,
  onApply,
}: ManualCropActionsProps) {
  const [isCropping, setIsCropping] = useState(false)

  const canCrop = !!image && !!cropRect && cropRect.w >= 1 && cropRect.h >= 1

  const handleCrop = async () => {
    if (!image || !cropRect || !canCrop) return

    setIsCropping(true)

    try {
      const blob = await cropImageToRect(
        image.file,
        cropRect,
        outputFormat,
        outputFormat === 'jpg' ? jpgBackgroundColor : undefined,
      )
      const newFilename = changeFileExtension(image.file.name, outputFormat)
      await deliverResults([{ id: image.id, name: newFilename, blob }], {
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
        disabled={isCropping || !canCrop}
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
            {onApply ? 'Apply' : 'Crop & Download'}
          </>
        )}
      </Button>
      {onApply ? null : (
        <Button
          onClick={onClear}
          variant="outline"
          size="lg"
          disabled={isCropping || !image}
        >
          Clear
        </Button>
      )}
    </div>
  )
}
