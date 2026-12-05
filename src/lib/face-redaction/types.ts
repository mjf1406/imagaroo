import type {
  DetectionMode,
  InferenceDevice,
  NormBox,
  NormPoint,
  RedactOutputFormat,
  RedactTarget,
} from './constants'

export type FaceRedactionProgress =
  | { stage: 'download'; file: string; loaded: number; total: number }
  | { stage: 'load' }
  | { stage: 'inference' }

export type DetectedBox = {
  box: NormBox
  kps: Array<NormPoint>
  score: number
}

export type DetectResult = {
  width: number
  height: number
  device: InferenceDevice
  boxes: Array<DetectedBox>
}

export type RedactRegion = {
  id: string
  box: NormBox
  kps: Array<NormPoint>
  score: number | null
  source: 'detector' | 'manual'
  redacted: boolean
}

export type WorkerDetectRequest = {
  type: 'detect'
  requestId: string
  target: RedactTarget
  detectionMode: DetectionMode
  bitmap: ImageBitmap
}

export type WorkerDisposeRequest = {
  type: 'dispose'
}

export type WorkerRequest = WorkerDetectRequest | WorkerDisposeRequest

export type WorkerProgressResponse = {
  type: 'progress'
  requestId: string
  progress: FaceRedactionProgress
}

export type WorkerBoxesResponse = {
  type: 'boxes'
  requestId: string
  width: number
  height: number
  device: InferenceDevice
  boxes: Array<DetectedBox>
}

export type WorkerErrorResponse = {
  type: 'error'
  requestId: string | null
  message: string
}

export type WorkerResponse =
  | WorkerProgressResponse
  | WorkerBoxesResponse
  | WorkerErrorResponse

export type { RedactOutputFormat }
