import { FACE_MODEL_SHA256, FACE_MODEL_URL, MODEL_CACHE } from './constants'

export class ModelFileMissingError extends Error {
  constructor() {
    super('The face model file is missing. Reload the page and try again.')
    this.name = 'ModelFileMissingError'
  }
}

async function sha256Hex(buffer: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function modelRequestUrl() {
  return new URL(FACE_MODEL_URL, self.location.href).href
}

async function readStream(
  response: Response,
  onProgress: (loaded: number, total: number) => void,
) {
  const total = Number(response.headers.get('content-length') ?? 0)
  const reader = response.body?.getReader()
  if (!reader) {
    const buffer = await response.arrayBuffer()
    onProgress(buffer.byteLength, buffer.byteLength)
    return buffer
  }
  const chunks: Array<Uint8Array> = []
  let loaded = 0
  for (;;) {
    const step = await reader.read()
    if (step.done) break
    if (!step.value) continue
    chunks.push(step.value)
    loaded += step.value.byteLength
    onProgress(loaded, total)
  }
  const out = new Uint8Array(loaded)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out.buffer
}

export async function loadFaceModelBytes(
  onProgress: (loaded: number, total: number) => void,
) {
  const url = modelRequestUrl()
  const cache = await caches.open(MODEL_CACHE)
  const cached = await cache.match(url)
  if (cached) {
    const buffer = await cached.arrayBuffer()
    if ((await sha256Hex(buffer)) === FACE_MODEL_SHA256) {
      onProgress(buffer.byteLength, buffer.byteLength)
      return buffer
    }
  }
  const response = await fetch(url)
  if (!response.ok) throw new ModelFileMissingError()
  const buffer = await readStream(response, onProgress)
  const hash = await sha256Hex(buffer)
  if (hash !== FACE_MODEL_SHA256) {
    throw new Error('The face model download did not match. It was discarded.')
  }
  await cache.put(
    url,
    new Response(buffer, {
      headers: { 'Content-Type': 'application/octet-stream' },
    }),
  )
  return buffer
}
