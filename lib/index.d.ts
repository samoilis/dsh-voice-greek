import type { Context } from './dsh.js';
export declare const name = "dsh-voice-greek";
export declare const inject: string[];
/**
 * Register a Greek-capable recognizer with the Host speech registry. Activation
 * only validates configuration: no model download, no network call, no worker.
 */
export declare function apply(ctx: Context, rawConfig: unknown): void;
