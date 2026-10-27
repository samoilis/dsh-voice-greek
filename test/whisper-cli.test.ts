import { describe, expect, it } from 'vitest'

import { buildCliArguments } from '../src/engines/whisper-cli.js'

describe('buildCliArguments', () => {
  it('writes a text file next to the temporary recording', () => {
    expect(
      buildCliArguments({
        modelPath: '/models/ggml-large-v3.bin',
        language: 'el',
        wavPath: '/tmp/speech.wav',
        outputBase: '/tmp/transcript',
        threads: undefined,
        extraArgs: [],
      }),
    ).toEqual(['-m', '/models/ggml-large-v3.bin', '-f', '/tmp/speech.wav', '-l', 'el', '-otxt', '-of', '/tmp/transcript'])
  })

  it('adds threads and extra arguments last', () => {
    const args = buildCliArguments({
      modelPath: '/m.bin',
      language: 'auto',
      wavPath: '/tmp/a.wav',
      outputBase: '/tmp/b',
      threads: 4,
      extraArgs: ['--no-prints'],
    })
    expect(args.slice(-3)).toEqual(['-t', '4', '--no-prints'])
    expect(args).toContain('auto')
  })
})
