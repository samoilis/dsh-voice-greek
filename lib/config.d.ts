/** Language hint meaning "detect it": omitted from every provider request. */
export declare const AUTO_LANGUAGE = "auto";
/** Greek first, English second: the two languages this plugin exists for. */
export declare const DEFAULT_LANGUAGES: readonly string[];
export type EngineKind = 'openai' | 'whisper-cli';
/** Settings for any OpenAI-compatible `/audio/transcriptions` endpoint. */
export interface OpenAiSettings {
    /** Base URL including the API version, without the trailing slash. */
    readonly baseUrl: string;
    readonly model: string;
    /** Inline key; only for throwaway testing, the environment variable wins by omission. */
    readonly apiKey: string | undefined;
    /** Environment variable read from the DSH host process when `apiKey` is absent. */
    readonly apiKeyEnv: string;
    /** Optional vocabulary hint forwarded as the `prompt` field. */
    readonly prompt: string | undefined;
}
/** Settings for a local whisper.cpp binary. */
export interface CliSettings {
    readonly command: string;
    /** Absolute path to a ggml model, for example ggml-large-v3.bin. */
    readonly modelPath: string;
    readonly threads: number | undefined;
    /** Appended verbatim after the managed arguments. */
    readonly extraArgs: readonly string[];
}
/** Validated plugin configuration. */
export interface VoiceGreekConfig {
    readonly providerId: string;
    readonly displayName: string;
    readonly languages: readonly string[];
    readonly engine: EngineKind;
    readonly timeoutMs: number;
    readonly maxAudioBytes: number;
    readonly openai: OpenAiSettings | undefined;
    readonly cli: CliSettings | undefined;
}
/**
 * Validate the loader-provided config once, at activation, so a typo fails loudly
 * instead of during the first recording.
 */
export declare function parseConfig(raw: unknown): VoiceGreekConfig;
