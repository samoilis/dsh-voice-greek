import type { OpenAiSettings } from '../config.js';
/**
 * POST one WAV recording to an OpenAI-compatible `/audio/transcriptions`
 * endpoint (OpenAI, Groq, faster-whisper server, whisper.cpp server).
 */
export declare function openaiTranscript(audio: Uint8Array, language: string, settings: OpenAiSettings, signal: AbortSignal, timeoutMs: number): Promise<string>;
