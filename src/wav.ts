import { fail } from './errors.js'

/** What the engines need to know about the recording before sending it anywhere. */
export interface WaveInfo {
  readonly sampleRate: number
  readonly channels: number
  readonly bitsPerSample: number
  readonly seconds: number
}

const RIFF_HEADER_BYTES = 12
const FMT_CHUNK_BYTES = 16

function ascii(view: DataView, offset: number, length: number): string {
  let text = ''
  for (let index = 0; index < length; index += 1) text += String.fromCharCode(view.getUint8(offset + index))
  return text
}

/**
 * Walk the RIFF chunks of a WAV recording and report its PCM facts. Chunk walking
 * (instead of a fixed 44-byte header) accepts files written by whisper.cpp samples
 * or ffmpeg, which add LIST/fact chunks.
 */
export function inspectWave(audio: Uint8Array, maxAudioBytes: number): WaveInfo {
  if (audio.byteLength > maxAudioBytes) fail(`audio exceeds ${maxAudioBytes} bytes`)
  if (audio.byteLength < RIFF_HEADER_BYTES + FMT_CHUNK_BYTES + 8) fail('audio must be a complete WAV recording')
  const view = new DataView(audio.buffer, audio.byteOffset, audio.byteLength)
  if (ascii(view, 0, 4) !== 'RIFF' || ascii(view, 8, 4) !== 'WAVE') {
    fail('audio must be a RIFF/WAVE recording')
  }

  let sampleRate = 0
  let channels = 0
  let bitsPerSample = 0
  let byteRate = 0
  let dataBytes: number | undefined

  let offset = RIFF_HEADER_BYTES
  while (offset + 8 <= audio.byteLength) {
    const id = ascii(view, offset, 4)
    const size = view.getUint32(offset + 4, true)
    const body = offset + 8
    if (body + size > audio.byteLength) fail(`WAV chunk ${JSON.stringify(id)} claims ${size} bytes past the end of the recording`)
    if (id === 'fmt ') {
      if (size < FMT_CHUNK_BYTES) fail('WAV fmt chunk is too short')
      const format = view.getUint16(body, true)
      if (format !== 1) fail('audio must be uncompressed PCM')
      channels = view.getUint16(body + 2, true)
      sampleRate = view.getUint32(body + 4, true)
      byteRate = view.getUint32(body + 8, true)
      bitsPerSample = view.getUint16(body + 14, true)
    } else if (id === 'data') {
      dataBytes = size
    }
    offset = body + size + (size % 2)
  }

  if (sampleRate === 0 || channels === 0 || bitsPerSample === 0) fail('WAV recording has no fmt chunk')
  if (dataBytes === undefined) fail('WAV recording has no data chunk')
  if (bitsPerSample !== 16 || channels !== 1) fail('audio must be 16-bit mono PCM')
  if (byteRate !== sampleRate * channels * (bitsPerSample / 8)) fail('WAV byte rate is inconsistent with its format')
  if (dataBytes === 0) fail('audio contains no samples')
  return { sampleRate, channels, bitsPerSample, seconds: dataBytes / byteRate }
}
