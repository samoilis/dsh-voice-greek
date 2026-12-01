import type { CliSettings } from '../config.js';
/** Arguments for one whisper.cpp run; exported so the plumbing is testable without a binary. */
export interface CliArguments {
    readonly modelPath: string;
    readonly language: string;
    readonly wavPath: string;
    readonly outputBase: string;
    readonly threads: number | undefined;
    readonly extraArgs: readonly string[];
}
export declare function buildCliArguments(input: CliArguments): string[];
/**
 * Write the recording to a private temporary directory, run whisper.cpp with
 * `-otxt`, and read the text file it produced. Nothing leaves the machine.
 */
export declare function cliTranscript(audio: Uint8Array, language: string, settings: CliSettings, signal: AbortSignal, timeoutMs: number): Promise<string>;
