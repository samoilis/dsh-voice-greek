#!/usr/bin/env node
// Transcribe one WAV file with the same code the plugin registers, without the GUI.
// usage: node scripts/smoke.mjs cfg.json audio.wav [language]
import { readFile } from 'node:fs/promises'

const usage = 'usage: node scripts/smoke.mjs <config.json> <audio.wav> [language]'
const [configPath, wavPath, language = 'el'] = process.argv.slice(2)
if (configPath === undefined || wavPath === undefined) {
  console.error(usage)
  process.exit(2)
}

try {
  const { parseConfig } = await import('../lib/config.js')
  const { createEngine } = await import('../lib/engines/index.js')
  const config = parseConfig(JSON.parse(await readFile(configPath, 'utf8')))
  const audio = new Uint8Array(await readFile(wavPath))
  const started = Date.now()
  const result = await createEngine(config).transcribe({ audio, language }, new AbortController().signal)
  console.log(JSON.stringify({ ...result, wallMs: Date.now() - started }, null, 2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
