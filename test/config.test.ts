import { describe, expect, it } from 'vitest'

import { parseConfig } from '../src/config.js'

describe('parseConfig', () => {
  it('defaults to the OpenAI-compatible engine', () => {
    const config = parseConfig({})
    expect(config.engine).toBe('openai')
    expect(config.providerId).toBe('whisper-cloud-el')
    expect(config.languages).toEqual(['auto', 'el', 'en'])
    expect(config.openai).toEqual({
      baseUrl: 'https://api.openai.com/v1',
      model: 'whisper-1',
      apiKey: undefined,
      apiKeyEnv: 'OPENAI_API_KEY',
      prompt: undefined,
    })
    expect(config.cli).toBeUndefined()
  })

  it('strips a trailing slash from the base URL', () => {
    expect(parseConfig({ openai: { baseUrl: 'https://api.example.test/v1/' } }).openai?.baseUrl).toBe(
      'https://api.example.test/v1',
    )
  })

  it('keeps auto first when the language list omits it', () => {
    expect(parseConfig({ languages: ['el'] }).languages).toEqual(['auto', 'el'])
  })

  it('requires cli.modelPath for the local engine', () => {
    expect(() => parseConfig({ engine: 'whisper-cli' })).toThrow(/cli\.modelPath is required/)
  })

  it('requires an absolute cli.modelPath', () => {
    expect(() => parseConfig({ engine: 'whisper-cli', cli: { modelPath: 'models/ggml.bin' } })).toThrow(/absolute/)
  })

  it('accepts a local whisper.cpp configuration', () => {
    const config = parseConfig({
      engine: 'whisper-cli',
      cli: { modelPath: '/models/ggml-large-v3.bin', threads: 8, extraArgs: ['--no-prints'] },
    })
    expect(config.providerId).toBe('whisper-local-el')
    expect(config.cli).toEqual({
      command: 'whisper-cli',
      modelPath: '/models/ggml-large-v3.bin',
      threads: 8,
      extraArgs: ['--no-prints'],
    })
  })

  it('rejects unknown engines and out-of-range timeouts', () => {
    expect(() => parseConfig({ engine: 'websocket' })).toThrow(/engine must be/)
    expect(() => parseConfig({ timeoutMs: 10 })).toThrow(/timeoutMs must be between/)
  })

  it('rejects a non-URL base URL', () => {
    expect(() => parseConfig({ openai: { baseUrl: 'api.openai.com/v1' } })).toThrow(/valid URL/)
  })
})
