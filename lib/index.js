import { parseConfig } from './config.js';
import { createEngine } from './engines/index.js';
export const name = 'dsh-voice-greek';
export const inject = ['speechToText'];
/**
 * Register a Greek-capable recognizer with the Host speech registry. Activation
 * only validates configuration: no model download, no network call, no worker.
 */
export function apply(ctx, rawConfig) {
    const config = parseConfig(rawConfig);
    const engine = createEngine(config);
    ctx.effect(() => {
        const dispose = ctx.speechToText.register({
            info: {
                id: config.providerId,
                name: config.displayName,
                location: config.engine === 'openai' ? 'cloud' : 'host-local',
                languages: config.languages,
            },
            transcribe: (input, signal) => engine.transcribe(input, signal),
        });
        return async () => {
            await dispose();
        };
    });
}
