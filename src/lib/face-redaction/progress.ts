import type { FaceRedactionProgress } from './types'
import type { RedactTarget } from './constants'

type HubProgressInfo = {
  status: string
  file?: string
  name?: string
  progress?: number
}

export function mapHubProgress(
  info: HubProgressInfo,
): FaceRedactionProgress | null {
  if (info.status === 'progress_total' || info.status === 'progress') {
    const percent = info.progress ?? 0
    return {
      stage: 'download',
      file: info.file ?? info.name ?? 'model',
      loaded: percent,
      total: 100,
    }
  }
  if (
    info.status === 'initiate' ||
    info.status === 'download' ||
    info.status === 'done' ||
    info.status === 'ready'
  ) {
    return { stage: 'load' }
  }
  return null
}

export function formatProgress(
  progress: FaceRedactionProgress,
  target: RedactTarget,
): string {
  if (progress.stage === 'download') {
    const percent =
      progress.total > 0
        ? Math.round((progress.loaded / progress.total) * 100)
        : 0
    if (progress.file) {
      return `Downloading ${progress.file} (${percent}%)`
    }
    return `Downloading model (${percent}%)`
  }
  if (progress.stage === 'load') {
    return 'Loading model'
  }
  return target === 'faces' ? 'Finding faces' : 'Finding people'
}
