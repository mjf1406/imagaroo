import { describe, expect, it } from 'vite-plus/test'

import { initialWorkspaceState, reduceWorkspace } from './workspace'
import type { WorkspaceState } from './workspace'

function fileNamed(name: string) {
  return new File([name], name, { type: 'image/png' })
}

function withImages(): WorkspaceState {
  return reduceWorkspace(initialWorkspaceState, {
    type: 'add',
    images: [
      { id: 'a', file: fileNamed('a.png'), preview: 'blob:a' },
      { id: 'b', file: fileNamed('b.png'), preview: 'blob:b' },
    ],
  }).state
}

describe('reduceWorkspace', () => {
  it('selects the first added image', () => {
    const next = withImages()
    expect(next.selectedId).toBe('a')
    expect(next.images.map((image) => image.id)).toEqual(['a', 'b'])
  })

  it('apply keeps the previous file for undo', () => {
    const applied = reduceWorkspace(withImages(), {
      type: 'apply',
      id: 'a',
      file: fileNamed('a-next.png'),
      preview: 'blob:a2',
    })

    expect(applied.revoke).toEqual([])
    expect(applied.state.images[0]?.file.name).toBe('a-next.png')
    expect(applied.state.images[0]?.preview).toBe('blob:a2')
    expect(applied.state.images[0]?.history).toEqual([
      { file: expect.any(File), preview: 'blob:a' },
    ])
    expect(applied.state.images[0]?.outputFormat).toBeNull()
  })

  it('undo restores the previous file and revokes the current preview', () => {
    const applied = reduceWorkspace(withImages(), {
      type: 'apply',
      id: 'a',
      file: fileNamed('a-next.png'),
      preview: 'blob:a2',
    }).state
    const undone = reduceWorkspace(applied, { type: 'undo', id: 'a' })

    expect(undone.revoke).toEqual(['blob:a2'])
    expect(undone.state.images[0]?.file.name).toBe('a.png')
    expect(undone.state.images[0]?.preview).toBe('blob:a')
    expect(undone.state.images[0]?.history).toEqual([])
  })

  it('undo does nothing when there is no history', () => {
    const undone = reduceWorkspace(withImages(), { type: 'undo', id: 'a' })
    expect(undone.revoke).toEqual([])
    expect(undone.state.images[0]?.preview).toBe('blob:a')
  })

  it('remove revokes the image and its history, then selects the neighbor', () => {
    const applied = reduceWorkspace(withImages(), {
      type: 'apply',
      id: 'a',
      file: fileNamed('a-next.png'),
      preview: 'blob:a2',
    }).state
    const removed = reduceWorkspace(applied, { type: 'remove', id: 'a' })

    expect(removed.revoke).toEqual(['blob:a2', 'blob:a'])
    expect(removed.state.images.map((image) => image.id)).toEqual(['b'])
    expect(removed.state.selectedId).toBe('b')
  })

  it('clear revokes every preview', () => {
    const cleared = reduceWorkspace(withImages(), { type: 'clear' })
    expect(cleared.state).toEqual(initialWorkspaceState)
    expect(cleared.revoke).toEqual(['blob:a', 'blob:b'])
  })
})
