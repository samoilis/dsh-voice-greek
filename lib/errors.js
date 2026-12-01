/** One wording for every rejection this plugin raises, so the voice UI shows whom to blame. */
export function fail(message) {
    throw new Error(`dsh-voice-greek: ${message}`);
}
