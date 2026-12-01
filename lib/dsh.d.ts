/**
 * The slice of the DeepSeek Harness speech API this plugin depends on. Declared
 * structurally so the package needs no dependency on cordis or DSH internals;
 * the Host passes its own service instance in.
 */
/** One finished recording exactly as the voice UI hands it to a recognizer. */
export interface SpeechInput {
    /** Canonical 16 kHz mono PCM16 WAV bytes. */
    readonly audio: Uint8Array;
    /** Language hint chosen in the voice UI, for example `el` or `auto`. */
    readonly language: string;
}
/** What a recognizer returns; the UI inserts the text into the draft. */
export interface SpeechTranscript {
    readonly text: string;
    readonly audioSeconds: number;
    readonly inferenceSeconds: number;
}
/** Facts the voice UI shows before a recording starts. */
export interface SpeechProviderInfo {
    readonly id: string;
    readonly name: string;
    readonly location: 'host-local' | 'cloud';
    /** Language hints offered in the UI; `auto` means automatic detection. */
    readonly languages: readonly string[];
}
/** One replaceable recognizer registered with the Host registry. */
export interface SpeechProvider {
    readonly info: SpeechProviderInfo;
    transcribe(input: SpeechInput, signal: AbortSignal): Promise<SpeechTranscript>;
}
/** The Host's speech registry (`ctx.speechToText`). */
export interface SpeechRegistry {
    register(provider: SpeechProvider): () => Promise<void>;
}
/** The Host context fields this plugin uses. */
export interface Context {
    readonly speechToText: SpeechRegistry;
    effect(callback: () => () => void | Promise<void>): void;
}
