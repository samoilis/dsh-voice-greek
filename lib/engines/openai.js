import { AUTO_LANGUAGE } from '../config.js';
import { fail } from '../errors.js';
const MAX_ERROR_BODY = 300;
function transcriptFromBody(body) {
    const trimmed = body.trim();
    if (trimmed.startsWith('{')) {
        let parsed;
        try {
            parsed = JSON.parse(trimmed);
        }
        catch {
            fail('transcription endpoint returned malformed JSON');
        }
        if (typeof parsed === 'object' && parsed !== null && 'text' in parsed && typeof parsed.text === 'string') {
            return parsed.text;
        }
        fail('transcription endpoint returned JSON without a text field');
    }
    if (trimmed === '')
        fail('transcription endpoint returned an empty body');
    return body;
}
/**
 * POST one WAV recording to an OpenAI-compatible `/audio/transcriptions`
 * endpoint (OpenAI, Groq, faster-whisper server, whisper.cpp server).
 */
export async function openaiTranscript(audio, language, settings, signal, timeoutMs) {
    const apiKey = settings.apiKey ?? process.env[settings.apiKeyEnv];
    if (apiKey === undefined || apiKey.trim() === '') {
        fail(`no API key: set ${settings.apiKeyEnv} in the DSH host environment or configure openai.apiKey`);
    }
    const form = new FormData();
    form.append('file', new Blob([audio], { type: 'audio/wav' }), 'speech.wav');
    form.append('model', settings.model);
    form.append('response_format', 'json');
    if (language !== AUTO_LANGUAGE)
        form.append('language', language);
    if (settings.prompt !== undefined)
        form.append('prompt', settings.prompt);
    const base = settings.baseUrl.endsWith('/') ? settings.baseUrl : `${settings.baseUrl}/`;
    const endpoint = new URL('audio/transcriptions', base);
    const combined = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
    let response;
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: { authorization: `Bearer ${apiKey}` },
            body: form,
            signal: combined,
        });
    }
    catch (error) {
        if (combined.aborted)
            fail(`transcription request cancelled or timed out after ${timeoutMs} ms`);
        fail(`transcription request failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    const body = await response.text();
    if (!response.ok)
        fail(`transcription request failed with HTTP ${response.status}: ${body.slice(0, MAX_ERROR_BODY)}`);
    return transcriptFromBody(body);
}
