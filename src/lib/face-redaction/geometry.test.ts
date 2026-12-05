import { describe, expect, it } from 'vite-plus/test'

import { detectionTiles, letterbox, mapInputToSource } from './geometry'

describe('letterbox', () => {
  it('scales to the short side and anchors at the top left', () => {
    const box = letterbox(1000, 500)
    expect(box.scale).toBeCloseTo(0.64)
    expect(box.resizedW).toBeCloseTo(640)
    expect(box.resizedH).toBeCloseTo(320)
  })

  it('maps input pixels back by dividing by scale', () => {
    expect(mapInputToSource(32, 16, 0.5, 10, 20)).toEqual({ x: 74, y: 52 })
  })
})

describe('tiles', () => {
  it('uses one full-frame pass in fast mode', () => {
    expect(detectionTiles(800, 600, 'fast')).toEqual([
      { sx: 0, sy: 0, sw: 800, sh: 600 },
    ])
  })

  it('adds a 2x2 overlap for thorough mode', () => {
    const thorough = detectionTiles(1750, 1750, 'thorough')
    expect(thorough).toHaveLength(5)
    expect(thorough[1].sw).toBeCloseTo(1000)
    expect(thorough[2].sx).toBeCloseTo(750)
  })
})
