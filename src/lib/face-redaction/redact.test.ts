import { describe, expect, it } from 'vite-plus/test'

import { redactionRect } from './redact'

describe('redaction geometry', () => {
  it('pads, shifts up, and contains landmarks', () => {
    const rect = redactionRect(
      { x: 0.2, y: 0.2, w: 0.1, h: 0.2 },
      [{ x: 0.15, y: 0.2 }],
      1000,
      500,
      0.35,
    )
    expect(rect.x).toBeCloseTo(150)
    expect(rect.y).toBeCloseTo(57)
    expect(rect.w).toBeCloseTo(185)
    expect(rect.h).toBeCloseTo(170)
  })

  it('does not shift a box that has no landmarks', () => {
    const rect = redactionRect(
      { x: 0.2, y: 0.2, w: 0.1, h: 0.2 },
      [],
      1000,
      500,
      0,
    )
    expect(rect.y).toBeCloseTo(100)
    expect(rect.h).toBeCloseTo(100)
  })

  it('clamps to the image', () => {
    const rect = redactionRect(
      { x: 0, y: 0, w: 0.1, h: 0.1 },
      [],
      100,
      100,
      0.35,
    )
    expect(rect.x).toBe(0)
    expect(rect.y).toBe(0)
  })
})
