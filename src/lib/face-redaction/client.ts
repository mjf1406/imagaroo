import type {
  DetectResult,
  FaceRedactionProgress,
  WorkerRequest,
  WorkerResponse,
} from './types'
import type { DetectionMode, RedactTarget } from './constants'
import FaceRedactionWorker from '@/workers/face-redaction.worker.ts?worker'

type PendingRequest = {
  resolve: (value: WorkerResponse) => void
  reject: (error: Error) => void
  onProgress?: (progress: FaceRedactionProgress) => void
}

export type WorkerLike = {
  postMessage: Worker['postMessage']
  addEventListener: (
    type: 'message',
    listener: (event: MessageEvent<WorkerResponse>) => void,
  ) => void
  removeEventListener: (
    type: 'message',
    listener: (event: MessageEvent<WorkerResponse>) => void,
  ) => void
  terminate: () => void
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export class FaceRedactionClient {
  private worker: WorkerLike
  private requestCount = 0
  private pending = new Map<string, PendingRequest>()
  private disposed = false
  private readonly handleMessage = (event: MessageEvent<WorkerResponse>) => {
    this.onMessage(event.data)
  }

  constructor(
    workerFactory: () => WorkerLike = () => new FaceRedactionWorker(),
  ) {
    this.worker = workerFactory()
    this.worker.addEventListener('message', this.handleMessage)
  }

  private nextRequestId(): string {
    this.requestCount += 1
    return `redact-${this.requestCount}`
  }

  private onMessage(message: WorkerResponse) {
    if (message.requestId === null) {
      if (message.type === 'error') {
        for (const pending of this.pending.values()) {
          pending.reject(new Error(message.message))
        }
        this.pending.clear()
      }
      return
    }

    const pending = this.pending.get(message.requestId)
    if (!pending) return

    if (message.type === 'progress') {
      pending.onProgress?.(message.progress)
      return
    }

    this.pending.delete(message.requestId)
    if (message.type === 'error') {
      pending.reject(new Error(message.message))
      return
    }
    pending.resolve(message)
  }

  private send(request: WorkerRequest, transfer?: Array<Transferable>): void {
    if (this.disposed) {
      throw new Error('Face redaction has been closed')
    }
    if (transfer && transfer.length > 0) {
      this.worker.postMessage(request, transfer)
    } else {
      this.worker.postMessage(request)
    }
  }

  private waitFor(
    requestId: string,
    onProgress?: (progress: FaceRedactionProgress) => void,
    signal?: AbortSignal,
  ): Promise<WorkerResponse> {
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject, onProgress })

      const onAbort = () => {
        if (!this.pending.has(requestId)) return
        this.pending.delete(requestId)
        reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'))
      }

      if (signal?.aborted) {
        onAbort()
        return
      }
      signal?.addEventListener('abort', onAbort, { once: true })
    })
  }

  async detect(
    bitmap: ImageBitmap,
    options: { target: RedactTarget; detectionMode: DetectionMode },
    onProgress?: (progress: FaceRedactionProgress) => void,
    signal?: AbortSignal,
  ): Promise<DetectResult> {
    if (signal?.aborted) {
      bitmap.close()
      throw new DOMException('Aborted', 'AbortError')
    }
    const requestId = this.nextRequestId()
    try {
      this.send(
        {
          type: 'detect',
          requestId,
          target: options.target,
          detectionMode: options.detectionMode,
          bitmap,
        },
        [bitmap],
      )
      const response = await this.waitFor(requestId, onProgress, signal)
      if (response.type !== 'boxes') {
        throw new Error('Unexpected response while finding boxes')
      }
      return {
        width: response.width,
        height: response.height,
        device: response.device,
        boxes: response.boxes,
      }
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) {
        throw error
      }
      throw error
    }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    for (const pending of this.pending.values()) {
      pending.reject(new DOMException('Aborted', 'AbortError'))
    }
    this.pending.clear()
    this.worker.postMessage({ type: 'dispose' })
    this.worker.removeEventListener('message', this.handleMessage)
    this.worker.terminate()
  }
}

let singleton: FaceRedactionClient | null = null

export function getFaceRedactionClient(): FaceRedactionClient {
  singleton ??= new FaceRedactionClient()
  return singleton
}

export function resetFaceRedactionClient() {
  singleton?.dispose()
  singleton = null
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    resetFaceRedactionClient()
  })
}
