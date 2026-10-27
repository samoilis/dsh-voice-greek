import { isAbsolute } from 'node:path'

import { fail } from './errors.js'

/** Language hint meaning "detect it": omitted from every provider request. */
export const AUTO_LANGUAGE = 'auto'

/** Greek first, English second: the two languages this plugin exists for. */
export const DEFAULT_LANGUAGES: readonly string[] = ['auto', 'el', 'en']

export type EngineKind = 'openai' | 'whisper-cli'

/** Settings for any OpenAI-compatible `/audio/transcriptions` endpoint. */
export interface OpenAiSettings {
  /** Base URL including the API version, without the trailing slash. */
  readonly baseUrl: string
  readonly model: string
  /** Inline key; only for throwaway testing, the environment variable wins by omission. */
  readonly apiKey: string | undefined
  /** Environment variable read from the DSH host process when `apiKey` is absent. */
  readonly apiKeyEnv: string
  /** Optional vocabulary hint forwarded as the `prompt` field. */
  readonly prompt: string | undefined
}

/** Settings for a local whisper.cpp binary. */
export interface CliSettings {
  readonly command: string
  /** Absolute path to a ggml model, for example ggml-large-v3.bin. */
  readonly modelPath: string
  readonly threads: number | undefined
  /** Appended verbatim after the managed arguments. */
  readonly extraArgs: readonly string[]
}

/** Validated plugin configuration. */
export interface VoiceGreekConfig {
  readonly providerId: string
  readonly displayName: string
  readonly languages: readonly string[]
  readonly engine: EngineKind
  readonly timeoutMs: number
  readonly maxAudioBytes: number
  readonly openai: OpenAiSettings | undefined
  readonly cli: CliSettings | undefined
}

const DEFAULT_PROVIDER_IDS: Record<EngineKind, string> = {
  openai: 'whisper-cloud-el',
  'whisper-cli': 'whisper-local-el',
}

const DEFAULT_TIMEOUT_MS = 120_000
const MIN_TIMEOUT_MS = 1_000
const MAX_TIMEOUT_MS = 600_000
const DEFAULT_MAX_AUDIO_BYTES = 8 * 1024 * 1024
const MAX_AUDIO_BYTES = 64 * 1024 * 1024

function record(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(`${field} must be a mapping`)
  return value as Record<string, unknown>
}

function text(source: Record<string, unknown>, key: string): string | undefined {
  const value = source[key]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string' || value.trim() === '') fail(`${key} must be a non-empty string`)
  return value.trim()
}

function integer(
  source: Record<string, unknown>,
  key: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const value = source[key]
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'number' || !Number.isInteger(value)) fail(`${key} must be an integer`)
  if (value < minimum || value > maximum) fail(`${key} must be between ${minimum} and ${maximum}`)
  return value
}

function parseLanguages(value: unknown): readonly string[] {
  if (value === undefined || value === null) return [...DEFAULT_LANGUAGES]
  if (!Array.isArray(value) || value.length === 0) fail('languages must be a non-empty list')
  const languages = value.map((entry) => {
    if (typeof entry !== 'string' || entry.trim() === '') fail('languages must contain non-empty strings')
    return entry.trim()
  })
  if (!languages.includes(AUTO_LANGUAGE)) languages.unshift(AUTO_LANGUAGE)
  return languages
}

function parseOpenAi(value: unknown): OpenAiSettings {
  const source = value === undefined || value === null ? {} : record(value, 'openai')
  const baseUrl = text(source, 'baseUrl') ?? 'https://api.openai.com/v1'
  let endpoint: URL
  try {
    endpoint = new URL(baseUrl)
  } catch {
    fail(`openai.baseUrl is not a valid URL: ${baseUrl}`)
  }
  if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') {
    fail('openai.baseUrl must be an http or https URL')
  }
  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    model: text(source, 'model') ?? 'whisper-1',
    apiKey: text(source, 'apiKey'),
    apiKeyEnv: text(source, 'apiKeyEnv') ?? 'OPENAI_API_KEY',
    prompt: text(source, 'prompt'),
  }
}

function parseCli(value: unknown): CliSettings {
  const source = value === undefined || value === null ? {} : record(value, 'cli')
  const modelPath = text(source, 'modelPath')
  if (modelPath === undefined) fail('cli.modelPath is required for the whisper-cli engine')
  if (!isAbsolute(modelPath)) fail(`cli.modelPath must be an absolute path: ${modelPath}`)
  const rawArgs = source.extraArgs
  let extraArgs: string[] = []
  if (rawArgs !== undefined && rawArgs !== null) {
    if (!Array.isArray(rawArgs)) fail('cli.extraArgs must be a list of strings')
    extraArgs = rawArgs.map((entry) => {
      if (typeof entry !== 'string') fail('cli.extraArgs must contain strings')
      return entry
    })
  }
  return {
    command: text(source, 'command') ?? 'whisper-cli',
    modelPath,
    threads: source.threads === undefined || source.threads === null ? undefined : integer(source, 'threads', 4, 1, 64),
    extraArgs,
  }
}

/**
 * Validate the loader-provided config once, at activation, so a typo fails loudly
 * instead of during the first recording.
 */
export function parseConfig(raw: unknown): VoiceGreekConfig {
  const root = raw === undefined || raw === null ? {} : record(raw, 'config')
  const engine = text(root, 'engine') ?? 'openai'
  if (engine !== 'openai' && engine !== 'whisper-cli') {
    fail('engine must be "openai" or "whisper-cli"')
  }
  return {
    providerId: text(root, 'providerId') ?? DEFAULT_PROVIDER_IDS[engine],
    displayName: text(root, 'displayName') ?? (engine === 'openai' ? 'Whisper (Greek, API)' : 'Whisper (Greek, local)'),
    languages: parseLanguages(root.languages),
    engine,
    timeoutMs: integer(root, 'timeoutMs', DEFAULT_TIMEOUT_MS, MIN_TIMEOUT_MS, MAX_TIMEOUT_MS),
    maxAudioBytes: integer(root, 'maxAudioBytes', DEFAULT_MAX_AUDIO_BYTES, 44, MAX_AUDIO_BYTES),
    openai: engine === 'openai' ? parseOpenAi(root.openai) : undefined,
    cli: engine === 'whisper-cli' ? parseCli(root.cli) : undefined,
  }
}
