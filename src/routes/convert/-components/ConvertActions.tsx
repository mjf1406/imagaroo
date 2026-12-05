import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import type { ImageFile } from '@/components/ImagePreview'
import { Button } from '@/components/ui/button'
import {
  changeFileExtension,
  convertImage,
  getFileExtension,
  hasTransparency,
} from '@/lib/image-converter'
import { deliverResults } from '@/lib/workspace'
import type { ApplyResult } from '@/lib/workspace'

interface ConvertActionsProps {
  images: Array<ImageFile>
  globalFormat: string
  backgroundColor?: string
  onClear: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
}

export function ConvertActions({
  images,
  globalFormat,
  backgroundColor,
  onClear,
  onApply,
}: ConvertActionsProps) {
  const [isConverting, setIsConverting] = useState(false)

  const handleConvert = async () => {
    if (images.length === 0) return

    setIsConverting(true)

    try {
      const convertedFiles: Array<ApplyResult> = []

      for (const image of images) {
        const targetFormat = image.outputFormat ?? globalFormat
        const formatLower = targetFormat.toLowerCase()

        // Determine if we need to use background color
        let bgColor: string | undefined
        if (
          backgroundColor &&
          (formatLower === 'jpg' || formatLower === 'jpeg')
        ) {
          // Check if image has transparency and is from WebP/PNG
          const originalExt = getFileExtension(image.file.name).toLowerCase()
          if (originalExt === 'webp' || originalExt === 'png') {
            try {
              const hasAlpha = await hasTransparency(image.file)
              if (hasAlpha) {
                bgColor = backgroundColor
              }
            } catch (error) {
              console.error('Error checking transparency:', error)
              // Default to using background color if check fails
              bgColor = backgroundColor
            }
          }
        }

        const blob = await convertImage(image.file, targetFormat, 0.92, bgColor)
        const newFilename = changeFileExtension(
          image.file.name,
          targetFormat === 'jpeg' ? 'jpg' : targetFormat,
        )
        convertedFiles.push({ id: image.id, name: newFilename, blob })
      }

      await deliverResults(convertedFiles, {
        zipName: 'converted-images.zip',
        onApply,
        onClear,
      })
    } catch (error) {
      console.error('Conversion error:', error)
      alert('An error occurred during conversion. Please try again.')
    } finally {
      setIsConverting(false)
    }
  }

  return (
    <div className="flex gap-4">
      <Button
        onClick={handleConvert}
        disabled={isConverting || images.length === 0}
        size="lg"
        className="flex-1"
      >
        {isConverting ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Converting...
          </>
        ) : (
          <>
            <Download className="mr-2 size-4" />
            {onApply ? 'Apply' : 'Convert & Download'}{' '}
            {!onApply && images.length > 1 ? `(${images.length} files)` : ''}
          </>
        )}
      </Button>
      {onApply ? null : (
        <Button
          onClick={onClear}
          variant="outline"
          size="lg"
          disabled={isConverting || images.length === 0}
        >
          Clear
        </Button>
      )}
    </div>
  )
}
