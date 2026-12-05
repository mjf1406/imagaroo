import { INPUT_SIZE, TILE_OVERLAP } from './constants'
import type { DetectionMode } from './constants'

export type Tile = { sx: number; sy: number; sw: number; sh: number }

export function letterbox(srcW: number, srcH: number, inputSize = INPUT_SIZE) {
  const scale = Math.min(inputSize / srcW, inputSize / srcH)
  return {
    scale,
    resizedW: srcW * scale,
    resizedH: srcH * scale,
    inputSize,
  }
}

export function mapInputToSource(
  x: number,
  y: number,
  scale: number,
  originX: number,
  originY: number,
) {
  return { x: originX + x / scale, y: originY + y / scale }
}

export function detectionTiles(
  width: number,
  height: number,
  mode: DetectionMode,
): Array<Tile> {
  const full: Tile = { sx: 0, sy: 0, sw: width, sh: height }
  if (mode === 'fast') return [full]
  const count = 2
  const tiles = [full]
  const denom = 1 + (count - 1) * (1 - TILE_OVERLAP)
  const tileW = width / denom
  const tileH = height / denom
  const stepX = tileW * (1 - TILE_OVERLAP)
  const stepY = tileH * (1 - TILE_OVERLAP)
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      let sx = col * stepX
      let sy = row * stepY
      if (sx + tileW > width) sx = Math.max(0, width - tileW)
      if (sy + tileH > height) sy = Math.max(0, height - tileH)
      tiles.push({
        sx,
        sy,
        sw: Math.min(tileW, width - sx),
        sh: Math.min(tileH, height - sy),
      })
    }
  }
  return tiles
}
