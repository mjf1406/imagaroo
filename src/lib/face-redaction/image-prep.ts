import { INPUT_SIZE } from './constants'
import type { Tile } from './geometry'

function canvas2d(width: number, height: number) {
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('This browser cannot draw on a canvas.')
  return { canvas, ctx }
}

export function detectionInput(bitmap: ImageBitmap, tile: Tile) {
  const { ctx } = canvas2d(INPUT_SIZE, INPUT_SIZE)
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE)
  const scale = Math.min(INPUT_SIZE / tile.sw, INPUT_SIZE / tile.sh)
  ctx.drawImage(
    bitmap,
    tile.sx,
    tile.sy,
    tile.sw,
    tile.sh,
    0,
    0,
    tile.sw * scale,
    tile.sh * scale,
  )
  const image = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE)
  const plane = INPUT_SIZE * INPUT_SIZE
  const data = new Float32Array(3 * plane)
  for (let i = 0; i < plane; i += 1) {
    const pixel = i * 4
    data[i] = (image.data[pixel] - 127.5) / 128
    data[plane + i] = (image.data[pixel + 1] - 127.5) / 128
    data[2 * plane + i] = (image.data[pixel + 2] - 127.5) / 128
  }
  return { data, scale }
}
