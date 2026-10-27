import type { VoiceGreekConfig } from '../config.js'
import type { SpeechInput, SpeechTranscript } from '../dsh.js'
import { fail } from '../errors.js'
import { normalizeTranscript } from '../transcript.js'
import { inspectWave } from '../wav.js'
import { openaiTranscript } from './openai.js'
import { cliTranscript } from './whisper-cli.js'

/** One recognizer bound to a validated configuration. */
export interface Engine {
  transcribe(input: SpeechInput, signal: AbortSignal): Promise<SpeechTranscript>
}

export function createEngine(config: VoiceGreekConfig): Engine {
  return {
    async transcribe(input, signal) {
      signal.throwIfAborted()
      if (!config.languages.includes(input.language)) {
        fail(`language ${JSON.stringify(input.language)} is not one of ${config.languages.join(', ')}`)
      }
      const wave = inspectWave(input.audio, config.maxAudioBytes)
      if (config.engine === 'whisper-cli' && wave.sampleRate !== 16_000) {
        fail(`whisper.cpp needs a 16 kHz recording, got ${wave.sampleRate} Hz`)
      }
      const started = performance.now()
      let text: string
      if (config.engine === 'openai' && config.openai !== undefined) {
        text = await openaiTranscript(input.audio, input.language, config.openai, signal, config.timeoutMs)
      } else if (config.engine === 'whisper-cli' && config.cli !== undefined) {
        text = await cliTranscript(input.audio, input.language, config.cli, signal, config.timeoutMs)
      } else {
        fail('engine configuration is incomplete')
      }
      return {
        text: normalizeTranscript(text),
        audioSeconds: wave.seconds,
        inferenceSeconds: (performance.now() - started) / 1000,
      }
    },
  }
}
