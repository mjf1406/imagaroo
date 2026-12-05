import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'

import type { NormBox, RedactRegion } from '@/lib/face-redaction'
import { redactionRect } from '@/lib/face-redaction'
import type { ImageFile } from '@/components/ImagePreview'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { isValidImageType } from '@/lib/image-converter'
import { cn } from '@/lib/utils'

type ImageSize = { width: number; height: number }
type NormPoint = { x: number; y: number }

interface RedactCanvasProps {
  image: ImageFile | null
  regions: Array<RedactRegion>
  imageSize: ImageSize | null
  padding: number
  color: string
  onImage: (file: File) => void
  onImageSize: (size: ImageSize) => void
  onToggle: (id: string) => void
  onAddBox: (box: NormBox) => void
}

function boxStyle(
  region: RedactRegion,
  imageSize: ImageSize | null,
  padding: number,
) {
  if (!imageSize || imageSize.width <= 0 || imageSize.height <= 0) {
    return {
      left: `${region.box.x * 100}%`,
      top: `${region.box.y * 100}%`,
      width: `${region.box.w * 100}%`,
      height: `${region.box.h * 100}%`,
    }
  }
  const rect = redactionRect(
    region.box,
    region.kps,
    imageSize.width,
    imageSize.height,
    padding,
  )
  return {
    left: `${(rect.x / imageSize.width) * 100}%`,
    top: `${(rect.y / imageSize.height) * 100}%`,
    width: `${(rect.w / imageSize.width) * 100}%`,
    height: `${(rect.h / imageSize.height) * 100}%`,
  }
}

export function RedactCanvas({
  image,
  regions,
  imageSize,
  padding,
  color,
  onImage,
  onImageSize,
  onToggle,
  onAddBox,
}: RedactCanvasProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [drag, setDrag] = useState<NormPoint | null>(null)
  const [current, setCurrent] = useState<NormPoint | null>(null)

  const takeFile = (file: File | undefined) => {
    if (!file || !isValidImageType(file)) return
    onImage(file)
  }

  const toNorm = (event: React.PointerEvent<HTMLDivElement>): NormPoint => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    return {
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
    }
  }

  if (!image) {
    return (
      <Card>
        <CardContent className="p-8">
          <div
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              setIsDragging(false)
            }}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)
              takeFile(event.dataTransfer.files[0])
            }}
            className={cn(
              'rounded-lg border-2 border-dashed p-12 text-center transition-colors',
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25',
            )}
          >
            <Upload className="mx-auto mb-4 size-12 text-muted-foreground" />
            <p className="mb-2 text-lg font-medium">
              Drag a photo here, or click to browse
            </p>
            <p className="mb-4 text-sm text-muted-foreground">
              Supports JPG, PNG, WEBP, AVIF, and ICO
            </p>
            <Button type="button" onClick={() => fileInputRef.current?.click()}>
              Choose photo
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/x-icon,.jpg,.jpeg,.png,.webp,.avif,.ico"
              className="hidden"
              onChange={(event) => {
                takeFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        </CardContent>
      </Card>
    )
  }

  const draft =
    drag && current
      ? {
          x: Math.min(drag.x, current.x),
          y: Math.min(drag.y, current.y),
          w: Math.abs(current.x - drag.x),
          h: Math.abs(current.y - drag.y),
        }
      : null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm text-muted-foreground">
          {image.file.name}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
        >
          Replace photo
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/x-icon,.jpg,.jpeg,.png,.webp,.avif,.ico"
          className="hidden"
          onChange={(event) => {
            takeFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      <div
        className="relative inline-block max-w-full touch-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return
          const point = toNorm(event)
          setDrag(point)
          setCurrent(point)
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (!drag) return
          setCurrent(toNorm(event))
        }}
        onPointerUp={(event) => {
          if (!drag || !imageSize) {
            setDrag(null)
            setCurrent(null)
            return
          }
          const end = toNorm(event)
          const box = {
            x: Math.min(drag.x, end.x),
            y: Math.min(drag.y, end.y),
            w: Math.abs(end.x - drag.x),
            h: Math.abs(end.y - drag.y),
          }
          setDrag(null)
          setCurrent(null)
          if (box.w * imageSize.width > 8 && box.h * imageSize.height > 8) {
            onAddBox(box)
          }
        }}
      >
        <img
          src={image.preview}
          alt={image.file.name}
          className="block h-auto max-h-[70vh] w-auto max-w-full"
          onLoad={(event) => {
            onImageSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }}
        />
        {regions.map((region) => (
          <button
            key={region.id}
            type="button"
            aria-pressed={region.redacted}
            aria-label={region.redacted ? 'Remove cover' : 'Cover this area'}
            className={cn(
              'absolute border-2',
              region.redacted
                ? 'border-transparent'
                : 'border-amber-500 bg-amber-500/15',
            )}
            style={{
              ...boxStyle(region, imageSize, padding),
              backgroundColor: region.redacted ? color : undefined,
            }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onToggle(region.id)}
          />
        ))}
        {draft ? (
          <div
            className="pointer-events-none absolute border-2 border-amber-500 bg-amber-500/15"
            style={{
              left: `${draft.x * 100}%`,
              top: `${draft.y * 100}%`,
              width: `${draft.w * 100}%`,
              height: `${draft.h * 100}%`,
            }}
          />
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        Click a box to cover it. Drag on empty space to add a box the scan
        missed.
      </p>
    </div>
  )
}
