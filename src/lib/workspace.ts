import type { ImageFile } from '@/components/ImagePreview'
import { createZip, downloadBlob } from '@/lib/zip-utils'

export type ApplyResult = {
  id: string
  blob: Blob
  name: string
}

export type ToolPanelProps = {
  images?: Array<ImageFile>
  selectedId?: string | null
  onFilesAdded?: (images: Array<ImageFile>) => void
  onRemove?: (id: string) => void
  onFormatChange?: (id: string, format: string | null) => void
  onClear?: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
  onReplaceImage?: (file: File) => void
  onDirtyChange?: (dirty: boolean) => void
  hideUpload?: boolean
}

export type WorkspaceSnapshot = {
  file: File
  preview: string
}

export type WorkspaceImage = {
  id: string
  file: File
  preview: string
  outputFormat: string | null
  history: Array<WorkspaceSnapshot>
}

export type WorkspaceState = {
  images: Array<WorkspaceImage>
  selectedId: string | null
}

export const initialWorkspaceState: WorkspaceState = {
  images: [],
  selectedId: null,
}

export type WorkspaceAction =
  | {
      type: 'add'
      images: Array<Pick<WorkspaceImage, 'id' | 'file' | 'preview'>>
    }
  | { type: 'remove'; id: string }
  | { type: 'select'; id: string }
  | { type: 'setFormat'; id: string; outputFormat: string | null }
  | { type: 'apply'; id: string; file: File; preview: string }
  | {
      type: 'applyMany'
      items: Array<{ id: string; file: File; preview: string }>
    }
  | { type: 'undo'; id: string }
  | { type: 'clear' }

export type WorkspaceResult = {
  state: WorkspaceState
  revoke: Array<string>
}

function withImage(
  state: WorkspaceState,
  id: string,
  update: (image: WorkspaceImage) => WorkspaceImage,
): WorkspaceState {
  return {
    ...state,
    images: state.images.map((image) =>
      image.id === id ? update(image) : image,
    ),
  }
}

function selectAfterRemove(
  images: Array<WorkspaceImage>,
  removedIndex: number,
  selectedId: string | null,
  removedId: string,
): string | null {
  if (selectedId !== removedId) return selectedId
  const next = images[removedIndex] ?? images[removedIndex - 1]
  return next?.id ?? null
}

export function reduceWorkspace(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceResult {
  switch (action.type) {
    case 'add': {
      if (action.images.length === 0) return { state, revoke: [] }
      const added: Array<WorkspaceImage> = action.images.map((image) => ({
        id: image.id,
        file: image.file,
        preview: image.preview,
        outputFormat: null,
        history: [],
      }))
      return {
        state: {
          images: [...state.images, ...added],
          selectedId: state.selectedId ?? added[0].id,
        },
        revoke: [],
      }
    }
    case 'remove': {
      const index = state.images.findIndex((image) => image.id === action.id)
      if (index < 0) return { state, revoke: [] }
      const removed = state.images[index]
      const images = state.images.filter((image) => image.id !== action.id)
      return {
        state: {
          images,
          selectedId: selectAfterRemove(
            images,
            index,
            state.selectedId,
            action.id,
          ),
        },
        revoke: [
          removed.preview,
          ...removed.history.map((snapshot) => snapshot.preview),
        ],
      }
    }
    case 'select': {
      if (!state.images.some((image) => image.id === action.id)) {
        return { state, revoke: [] }
      }
      return {
        state: { ...state, selectedId: action.id },
        revoke: [],
      }
    }
    case 'setFormat': {
      if (!state.images.some((image) => image.id === action.id)) {
        return { state, revoke: [] }
      }
      return {
        state: withImage(state, action.id, (image) => ({
          ...image,
          outputFormat: action.outputFormat,
        })),
        revoke: [],
      }
    }
    case 'apply': {
      return reduceWorkspace(state, {
        type: 'applyMany',
        items: [{ id: action.id, file: action.file, preview: action.preview }],
      })
    }
    case 'applyMany': {
      const known = new Set(state.images.map((image) => image.id))
      const items = action.items.filter((item) => known.has(item.id))
      if (items.length === 0) return { state, revoke: [] }
      const nextById = new Map(items.map((item) => [item.id, item]))
      return {
        state: {
          ...state,
          images: state.images.map((image) => {
            const next = nextById.get(image.id)
            if (!next) return image
            return {
              ...image,
              file: next.file,
              preview: next.preview,
              outputFormat: null,
              history: [
                ...image.history,
                { file: image.file, preview: image.preview },
              ],
            }
          }),
        },
        revoke: [],
      }
    }
    case 'undo': {
      const current = state.images.find((image) => image.id === action.id)
      if (!current || current.history.length === 0) {
        return { state, revoke: [] }
      }
      const previous = current.history[current.history.length - 1]
      return {
        state: withImage(state, action.id, (image) => ({
          ...image,
          file: previous.file,
          preview: previous.preview,
          outputFormat: null,
          history: image.history.slice(0, -1),
        })),
        revoke: [current.preview],
      }
    }
    case 'clear': {
      return {
        state: initialWorkspaceState,
        revoke: state.images.flatMap((image) => [
          image.preview,
          ...image.history.map((snapshot) => snapshot.preview),
        ]),
      }
    }
  }
}

export function commitWorkspace(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceState {
  const result = reduceWorkspace(state, action)
  for (const url of result.revoke) {
    URL.revokeObjectURL(url)
  }
  return result.state
}

export function toImageFile(image: WorkspaceImage): ImageFile {
  return {
    id: image.id,
    file: image.file,
    preview: image.preview,
    outputFormat: image.outputFormat,
  }
}

export function fileFromBlob(blob: Blob, name: string): File {
  return new File([blob], name, {
    type: blob.type || 'application/octet-stream',
  })
}

export async function deliverResults(
  files: Array<ApplyResult>,
  options: {
    zipName: string
    onApply?: (results: Array<ApplyResult>) => void | Promise<void>
    onClear: () => void
  },
): Promise<void> {
  if (options.onApply) {
    await options.onApply(files)
    return
  }
  if (files.length === 1) {
    downloadBlob(files[0].blob, files[0].name)
  } else {
    const zipBlob = await createZip(files)
    downloadBlob(zipBlob, options.zipName)
  }
  options.onClear()
}
