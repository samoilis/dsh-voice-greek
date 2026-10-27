import { describe, expect, it } from 'vitest'

import { apply } from '../src/index.js'
import type { SpeechProvider } from '../src/dsh.js'

interface FakeContext {
  readonly speechToText: { register(provider: SpeechProvider): () => Promise<void> }
  effect(callback: () => () => void | Promise<void>): void
}

function mount(config: unknown) {
  const registered: SpeechProvider[] = []
  const disposers: Array<() => void | Promise<void>> = []
  const ctx: FakeContext = {
    speechToText: {
      register(provider) {
        registered.push(provider)
        return async () => {}
      },
    },
    effect(callback) {
      disposers.push(callback())
    },
  }
  apply(ctx, config)
  return { registered, disposers }
}

describe('apply', () => {
  it('registers one cloud provider that advertises Greek', () => {
    const { registered, disposers } = mount({ engine: 'openai', openai: { apiKey: 'test' } })
    expect(registered).toHaveLength(1)
    expect(disposers).toHaveLength(1)
    expect(registered[0]?.info).toMatchObject({
      id: 'whisper-cloud-el',
      location: 'cloud',
      languages: ['auto', 'el', 'en'],
    })
  })

  it('registers a host-local provider for whisper.cpp', () => {
    const { registered } = mount({ engine: 'whisper-cli', cli: { modelPath: '/models/ggml.bin' } })
    expect(registered[0]?.info.id).toBe('whisper-local-el')
    expect(registered[0]?.info.location).toBe('host-local')
  })

  it('fails at activation on an invalid configuration', () => {
    expect(() => mount({ engine: 'whisper-cli' })).toThrow(/cli\.modelPath/)
  })
})
