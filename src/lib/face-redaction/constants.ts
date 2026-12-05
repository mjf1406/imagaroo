export const INPUT_SIZE = 640
export const STRIDES = [8, 16, 32] as const
export const ANCHORS_PER_CELL = 2
export const DETECTION_SCORE_THRESHOLD = 0.3
export const LOW_CONFIDENCE_THRESHOLD = 0.5
export const MIN_BOX_SIDE_PX = 16
export const NMS_IOU = 0.4
export const NMS_CONTAIN = 0.7
export const TILE_OVERLAP = 0.25

export const DEFAULT_REDACTION_PADDING = 0.35
export const PEOPLE_DEFAULT_PADDING = 0
export const REDACTION_SHIFT_UP = 0.08
export const PERSON_SCORE_THRESHOLD = 0.5

export const FACE_MODEL_URL = '/models/det_500m.onnx'
export const FACE_MODEL_SHA256 =
  '5e4447f50245bbd7966bd6c0fa52938c61474a04ec7def48753668a9d8b4ea3a'
export const MODEL_CACHE = 'imagaroo-face-models-v1'
export const PEOPLE_MODEL_ID = 'Xenova/yolos-tiny'
export const ORT_VERSION = '1.31.0-dev.20260914-8d85527a0'

export type DetectionMode = 'fast' | 'thorough'
export type RedactTarget = 'faces' | 'people'
export type RedactOutputFormat = 'png' | 'webp' | 'jpg'
export type InferenceDevice = 'webgpu' | 'wasm'

export type NormBox = { x: number; y: number; w: number; h: number }
export type NormPoint = { x: number; y: number }
export type PixelBox = { x1: number; y1: number; x2: number; y2: number }
export type PixelRect = { x: number; y: number; w: number; h: number }
