/** What the engines need to know about the recording before sending it anywhere. */
export interface WaveInfo {
    readonly sampleRate: number;
    readonly channels: number;
    readonly bitsPerSample: number;
    readonly seconds: number;
}
/**
 * Walk the RIFF chunks of a WAV recording and report its PCM facts. Chunk walking
 * (instead of a fixed 44-byte header) accepts files written by whisper.cpp samples
 * or ffmpeg, which add LIST/fact chunks.
 */
export declare function inspectWave(audio: Uint8Array, maxAudioBytes: number): WaveInfo;
