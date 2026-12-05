import { env, pipeline } from '@huggingface/transformers'
import { InferenceSession, Tensor, env as ortEnv } from 'onnxruntime-web/webgpu'

import {
  INPUT_SIZE,
  ORT_VERSION,
  PEOPLE_MODEL_ID,
  PERSON_SCORE_THRESHOLD,
} from '@/lib/face-redaction/constants'
import type {
  DetectionMode,
  InferenceDevice,
} from '@/lib/face-redaction/constants'
import { detectionTiles } from '@/lib/face-redaction/geometry'
import { detectionInput } from '@/lib/face-redaction/image-prep'
import { loadFaceModelBytes } from '@/lib/face-redaction/model-cache'
import { mapHubProgress } from '@/lib/face-redaction/progress'
import { decodeScrfd, nms } from '@/lib/face-redaction/scrfd'
import type { TensorView } from '@/lib/face-redaction/scrfd'
import type {
  DetectedBox,
  WorkerRequest,
  WorkerResponse,
} from '@/lib/face-redaction/types'

type PersonBox = { xmin: number; ymin: number; xmax: number; ymax: number }
type PersonDet = { label: string; score: number; box: PersonBox }
type PeopleDetector = {
  (
    image: OffscreenCanvas,
    options?: { threshold?: number },
  ): Promise<Array<PersonDet> | Array<Array<PersonDet>>>
  dispose: () => Promise<void>
}

type HubProgressInfo = {
  status: string
  file?: string
  name?: string
  progress?: number
}

type WorkerScope = {
  postMessage: (message: WorkerResponse) => void
  addEventListener: (
    type: 'message',
    listener: (event: MessageEvent<WorkerRequest>) => void,
  ) => void
}

const ctx = self as unknown as WorkerScope

ortEnv.wasm.numThreads = 1
ortEnv.wasm.proxy = false
ortEnv.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`

env.allowLocalModels = false
env.useBrowserCache = true
env.useWasmCache = true
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1
  env.backends.onnx.wasm.proxy = false
  const onnxWebVersion = env.backends.onnx.versions?.web
  if (onnxWebVersion) {
    env.backends.onnx.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${onnxWebVersion}/dist/`
  }
}

let faceSession: InferenceSession | null = null
let faceDevice: InferenceDevice | null = null
let faceBuffer: ArrayBuffer | null = null
let people: PeopleDetector | null = null
let peopleDevice: InferenceDevice | null = null
let taskQueue: Promise<void> = Promise.resolve()

function post(message: WorkerResponse) {
  ctx.postMessage(message)
}

function clamp01(value: number) {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

function devicesToTry(skip: ReadonlyArray<InferenceDevice>) {
  const devices: Array<InferenceDevice> = []
  if (!skip.includes('webgpu') && navigator.gpu) devices.push('webgpu')
  if (!skip.includes('wasm')) devices.push('wasm')
  return devices
}

async function outputsOf(
  session: InferenceSession,
  data: Float32Array,
): Promise<Array<TensorView>> {
  const tensor = new Tensor('float32', data, [1, 3, INPUT_SIZE, INPUT_SIZE])
  const inputName = session.inputNames[0]
  try {
    const result = await session.run({ [inputName]: tensor })
    const views: Array<TensorView> = []
    for (const name of session.outputNames) {
      const output = result[name]
      const raw = await output.getData(true)
      const floats =
        raw instanceof Float32Array
          ? raw
          : Float32Array.from(raw as ArrayLike<number>)
      views.push({ name, data: floats, dims: [...output.dims] })
      output.dispose()
    }
    return views
  } finally {
    tensor.dispose()
  }
}

async function releaseFaceSession() {
  if (!faceSession) return
  await faceSession.release()
  faceSession = null
  faceDevice = null
}

async function ensureFaceSession(
  requestId: string,
  skip: ReadonlyArray<InferenceDevice> = [],
) {
  if (faceSession && faceDevice && !skip.includes(faceDevice)) return
  await releaseFaceSession()
  post({ type: 'progress', requestId, progress: { stage: 'load' } })
  faceBuffer ??= await loadFaceModelBytes((loaded, total) => {
    post({
      type: 'progress',
      requestId,
      progress: {
        stage: 'download',
        file: 'det_500m.onnx',
        loaded,
        total,
      },
    })
  })
  const devices = devicesToTry(skip)
  if (devices.length === 0) {
    throw new Error('No compatible face-detection backend is available.')
  }
  let lastError: unknown
  for (const device of devices) {
    try {
      faceSession = await InferenceSession.create(faceBuffer.slice(0), {
        executionProviders: [device],
        graphOptimizationLevel: 'all',
      })
      faceDevice = device
      return
    } catch (error) {
      lastError = error
      faceSession = null
      faceDevice = null
    }
  }
  const message =
    lastError instanceof Error
      ? lastError.message
      : 'Could not load the face model'
  throw new Error(message)
}

async function runFaces(
  bitmap: ImageBitmap,
  mode: DetectionMode,
): Promise<Array<DetectedBox>> {
  if (!faceSession) throw new Error('The face model is not loaded.')
  const found = []
  for (const tile of detectionTiles(bitmap.width, bitmap.height, mode)) {
    const input = detectionInput(bitmap, tile)
    const outputs = await outputsOf(faceSession, input.data)
    found.push(
      ...decodeScrfd(outputs, {
        scale: input.scale,
        originX: tile.sx,
        originY: tile.sy,
      }),
    )
  }
  return nms(found).map((det) => ({
    box: {
      x: clamp01(det.x1 / bitmap.width),
      y: clamp01(det.y1 / bitmap.height),
      w: clamp01((det.x2 - det.x1) / bitmap.width),
      h: clamp01((det.y2 - det.y1) / bitmap.height),
    },
    kps: det.kps.map((point) => ({
      x: clamp01(point.x / bitmap.width),
      y: clamp01(point.y / bitmap.height),
    })),
    score: det.score,
  }))
}

async function detectFaces(
  requestId: string,
  bitmap: ImageBitmap,
  mode: DetectionMode,
) {
  await ensureFaceSession(requestId)
  post({ type: 'progress', requestId, progress: { stage: 'inference' } })
  try {
    const boxes = await runFaces(bitmap, mode)
    return { boxes, device: faceDevice ?? 'wasm' }
  } catch (error) {
    if (faceDevice !== 'webgpu') throw error
    await ensureFaceSession(requestId, ['webgpu'])
    const boxes = await runFaces(bitmap, mode)
    return { boxes, device: faceDevice ?? 'wasm' }
  }
}

async function releasePeople() {
  if (!people) return
  await people.dispose()
  people = null
  peopleDevice = null
}

async function ensurePeople(
  requestId: string,
  skip: ReadonlyArray<InferenceDevice> = [],
) {
  if (people && peopleDevice && !skip.includes(peopleDevice)) return
  await releasePeople()
  const devices = devicesToTry(skip)
  if (devices.length === 0) {
    throw new Error('No compatible people-detection backend is available.')
  }
  let lastError: unknown
  for (const device of devices) {
    try {
      post({ type: 'progress', requestId, progress: { stage: 'load' } })
      const loaded = await pipeline('object-detection', PEOPLE_MODEL_ID, {
        device,
        dtype: 'q8',
        progress_callback: (info: HubProgressInfo) => {
          const progress = mapHubProgress(info)
          if (!progress) return
          post({ type: 'progress', requestId, progress })
        },
      })
      people = loaded as unknown as PeopleDetector
      peopleDevice = device
      return
    } catch (error) {
      lastError = error
      people = null
      peopleDevice = null
    }
  }
  const message =
    lastError instanceof Error
      ? lastError.message
      : 'Could not load the people model'
  throw new Error(message)
}

function personList(
  output: Awaited<ReturnType<PeopleDetector>>,
): Array<PersonDet> {
  if (output.length === 0) return []
  if (Array.isArray(output[0])) return output[0]
  return output as Array<PersonDet>
}

async function runPeople(bitmap: ImageBitmap): Promise<Array<DetectedBox>> {
  if (!people) throw new Error('The people model is not loaded.')
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const canvasCtx = canvas.getContext('2d')
  if (!canvasCtx) throw new Error('This browser cannot draw on a canvas.')
  canvasCtx.drawImage(bitmap, 0, 0)
  const output = await people(canvas, { threshold: PERSON_SCORE_THRESHOLD })
  const boxes: Array<DetectedBox> = []
  for (const det of personList(output)) {
    if (det.label.toLowerCase() !== 'person') continue
    const width = det.box.xmax - det.box.xmin
    const height = det.box.ymax - det.box.ymin
    if (Math.min(width, height) < 8) continue
    boxes.push({
      box: {
        x: clamp01(det.box.xmin / bitmap.width),
        y: clamp01(det.box.ymin / bitmap.height),
        w: clamp01(width / bitmap.width),
        h: clamp01(height / bitmap.height),
      },
      kps: [],
      score: det.score,
    })
  }
  return boxes
}

async function detectPeople(requestId: string, bitmap: ImageBitmap) {
  await ensurePeople(requestId)
  post({ type: 'progress', requestId, progress: { stage: 'inference' } })
  try {
    const boxes = await runPeople(bitmap)
    return { boxes, device: peopleDevice ?? 'wasm' }
  } catch (error) {
    if (peopleDevice !== 'webgpu') throw error
    await ensurePeople(requestId, ['webgpu'])
    const boxes = await runPeople(bitmap)
    return { boxes, device: peopleDevice ?? 'wasm' }
  }
}

async function handleRequest(request: WorkerRequest) {
  if (request.type === 'dispose') {
    await releaseFaceSession()
    await releasePeople()
    faceBuffer = null
    return
  }

  const { requestId, bitmap } = request
  try {
    const result =
      request.target === 'faces'
        ? await detectFaces(requestId, bitmap, request.detectionMode)
        : await detectPeople(requestId, bitmap)
    post({
      type: 'boxes',
      requestId,
      width: bitmap.width,
      height: bitmap.height,
      device: result.device,
      boxes: result.boxes,
    })
  } catch (error) {
    post({
      type: 'error',
      requestId,
      message:
        error instanceof Error
          ? error.message
          : 'Could not find boxes in this photo',
    })
  } finally {
    bitmap.close()
  }
}

ctx.addEventListener('message', (event) => {
  taskQueue = taskQueue
    .then(() => handleRequest(event.data))
    .catch((error: unknown) => {
      post({
        type: 'error',
        requestId: null,
        message:
          error instanceof Error
            ? error.message
            : 'Face redaction worker failed',
      })
    })
})
