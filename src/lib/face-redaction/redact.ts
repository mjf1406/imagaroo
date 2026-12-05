import { REDACTION_SHIFT_UP } from './constants'
import type {
  NormBox,
  NormPoint,
  PixelRect,
  RedactOutputFormat,
} from './constants'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function redactionRect(
  box: NormBox,
  kps: ReadonlyArray<NormPoint>,
  width: number,
  height: number,
  padding: number,
): PixelRect {
  const bx = box.x * width
  const by = box.y * height
  const bw = box.w * width
  const bh = box.h * height
  let x1 = bx - padding * bw
  let y1 = by - padding * bh
  let x2 = bx + bw + padding * bw
  let y2 = by + bh + padding * bh
  if (kps.length > 0) {
    const shift = REDACTION_SHIFT_UP * bh
    y1 -= shift
    y2 -= shift
  }
  for (const point of kps) {
    const px = point.x * width
    const py = point.y * height
    x1 = Math.min(x1, px)
    y1 = Math.min(y1, py)
    x2 = Math.max(x2, px)
    y2 = Math.max(y2, py)
  }
  x1 = clamp(x1, 0, width)
  y1 = clamp(y1, 0, height)
  x2 = clamp(x2, 0, width)
  y2 = clamp(y2, 0, height)
  return { x: x1, y: y1, w: Math.max(0, x2 - x1), h: Math.max(0, y2 - y1) }
}

function mimeType(format: RedactOutputFormat) {
  if (format === 'jpg') return 'image/jpeg'
  if (format === 'png') return 'image/png'
  return 'image/webp'
}

export async function renderRedacted(
  source: Blob,
  regions: ReadonlyArray<{ box: NormBox; kps: ReadonlyArray<NormPoint> }>,
  options: { padding: number; color: string; format: RedactOutputFormat },
): Promise<Blob> {
  const bitmap = await createImageBitmap(source, {
    imageOrientation: 'from-image',
  })
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser cannot draw on a canvas.')
    ctx.drawImage(bitmap, 0, 0)
    ctx.fillStyle = options.color
    for (const region of regions) {
      const rect = redactionRect(
        region.box,
        region.kps,
        bitmap.width,
        bitmap.height,
        options.padding,
      )
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h)
    }
    const blob = await canvas.convertToBlob({
      type: mimeType(options.format),
      quality: options.format === 'png' ? undefined : 0.92,
    })
    if (!blob) throw new Error('Could not encode the image.')
    return blob
  } finally {
    bitmap.close()
  }
}
