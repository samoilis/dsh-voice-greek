import type { VoiceGreekConfig } from '../config.js';
import type { SpeechInput, SpeechTranscript } from '../dsh.js';
/** One recognizer bound to a validated configuration. */
export interface Engine {
    transcribe(input: SpeechInput, signal: AbortSignal): Promise<SpeechTranscript>;
}
export declare function createEngine(config: VoiceGreekConfig): Engine;
