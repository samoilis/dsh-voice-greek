import { describe, expect, it } from 'vitest'

import { inspectWave } from '../src/wav.js'

function chunk(id: string, body: Uint8Array): Uint8Array {
  const padded = body.length % 2 === 0 ? body : new Uint8Array([...body, 0])
  const bytes = new Uint8Array(8 + padded.length)
  const view = new DataView(bytes.buffer)
  for (let index = 0; index < 4; index += 1) bytes[index] = id.charCodeAt(index)
  view.setUint32(4, body.length, true)
  bytes.set(padded, 8)
  return bytes
}

function fmtChunk(sampleRate: number, channels: number, bits: number): Uint8Array {
  const body = new Uint8Array(16)
  const view = new DataView(body.buffer)
  view.setUint16(0, 1, true)
  view.setUint16(2, channels, true)
  view.setUint32(4, sampleRate, true)
  view.setUint32(8, sampleRate * channels * (bits / 8), true)
  view.setUint16(12, channels * (bits / 8), true)
  view.setUint16(14, bits, true)
  return chunk('fmt ', body)
}

function wav(options: { seconds?: number; sampleRate?: number; channels?: number; bits?: number; extra?: boolean } = {}): Uint8Array {
  const { seconds = 1, sampleRate = 16_000, channels = 1, bits = 16, extra = false } = options
  const samples = new Uint8Array(Math.round(seconds * sampleRate) * channels * (bits / 8))
  const parts = [fmtChunk(sampleRate, channels, bits)]
  if (extra) parts.push(chunk('LIST', new Uint8Array([1, 2, 3, 4])))
  parts.push(chunk('data', samples))
  const body = parts.reduce((total, part) => total + part.length, 0)
  const bytes = new Uint8Array(12 + body)
  const view = new DataView(bytes.buffer)
  bytes.set([0x52, 0x49, 0x46, 0x46], 0)
  view.setUint32(4, bytes.length - 8, true)
  bytes.set([0x57, 0x41, 0x56, 0x45], 8)
  let offset = 12
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.length
  }
  return bytes
}

describe('inspectWave', () => {
  it('reads duration from a canonical 16 kHz mono recording', () => {
    expect(inspectWave(wav({ seconds: 1.5 }), 1024 * 1024)).toEqual({
      sampleRate: 16_000,
      channels: 1,
      bitsPerSample: 16,
      seconds: 1.5,
    })
  })

  it('skips unrelated chunks such as LIST', () => {
    expect(inspectWave(wav({ seconds: 2, extra: true }), 1024 * 1024).seconds).toBe(2)
  })

  it('rejects a recording that is not RIFF/WAVE', () => {
    expect(() => inspectWave(new Uint8Array(64), 1024)).toThrow(/RIFF\/WAVE/)
  })

  it('rejects stereo audio', () => {
    expect(() => inspectWave(wav({ channels: 2 }), 1024 * 1024)).toThrow(/16-bit mono/)
  })

  it('rejects 8-bit audio', () => {
    expect(() => inspectWave(wav({ bits: 8 }), 1024 * 1024)).toThrow(/16-bit mono/)
  })

  it('rejects recordings above the configured size', () => {
    expect(() => inspectWave(wav({ seconds: 1 }), 1024)).toThrow(/exceeds 1024 bytes/)
  })
})
