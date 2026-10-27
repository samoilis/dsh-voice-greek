import { afterEach, describe, expect, it, vi } from 'vitest'

import { openaiTranscript } from '../src/engines/openai.js'

const settings = {
  baseUrl: 'https://api.example.test/v1',
  model: 'whisper-1',
  apiKey: 'test-key',
  apiKeyEnv: 'DSH_TEST_KEY',
  prompt: undefined,
}

interface Call {
  readonly url: string
  readonly init: RequestInit
}

function stubFetch(respond: () => Response): Call[] {
  const calls: Call[] = []
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    calls.push({ url: String(url), init })
    return respond()
  })
  return calls
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.DSH_TEST_KEY
})

describe('openaiTranscript', () => {
  it('posts the recording with model, language and bearer key', async () => {
    const calls = stubFetch(
      () => new Response(JSON.stringify({ text: 'γεια σου' }), { status: 200 }),
    )
    const text = await openaiTranscript(new Uint8Array([1, 2, 3]), 'el', settings, new AbortController().signal, 5_000)

    expect(text).toBe('γεια σου')
    const call = calls[0]
    expect(call?.url).toBe('https://api.example.test/v1/audio/transcriptions')
    expect((call?.init.headers as Record<string, string>).authorization).toBe('Bearer test-key')
    const form = call?.init.body as FormData
    expect(form.get('model')).toBe('whisper-1')
    expect(form.get('language')).toBe('el')
    expect(form.get('file')).toBeInstanceOf(Blob)
  })

  it('omits language when detection is requested', async () => {
    const calls = stubFetch(() => new Response(JSON.stringify({ text: 'ok' }), { status: 200 }))
    await openaiTranscript(new Uint8Array([1]), 'auto', settings, new AbortController().signal, 5_000)
    expect((calls[0]?.init.body as FormData).get('language')).toBeNull()
  })

  it('accepts a plain-text answer', async () => {
    stubFetch(() => new Response('καλημέρα', { status: 200 }))
    await expect(
      openaiTranscript(new Uint8Array([1]), 'el', settings, new AbortController().signal, 5_000),
    ).resolves.toBe('καλημέρα')
  })

  it('reads the key from the configured environment variable', async () => {
    process.env.DSH_TEST_KEY = 'from-env'
    const calls = stubFetch(() => new Response(JSON.stringify({ text: 'ok' }), { status: 200 }))
    await openaiTranscript(new Uint8Array([1]), 'el', { ...settings, apiKey: undefined }, new AbortController().signal, 5_000)
    expect((calls[0]?.init.headers as Record<string, string>).authorization).toBe('Bearer from-env')
  })

  it('fails with the variable name when no key is available', async () => {
    await expect(
      openaiTranscript(new Uint8Array([1]), 'el', { ...settings, apiKey: undefined }, new AbortController().signal, 5_000),
    ).rejects.toThrow(/set DSH_TEST_KEY/)
  })

  it('reports the HTTP status without dumping the whole body', async () => {
    stubFetch(() => new Response('unauthorized', { status: 401 }))
    await expect(
      openaiTranscript(new Uint8Array([1]), 'el', settings, new AbortController().signal, 5_000),
    ).rejects.toThrow(/HTTP 401/)
  })
})
