import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fail } from '../errors.js';
const MAX_STDERR = 8_000;
export function buildCliArguments(input) {
    const args = [
        '-m',
        input.modelPath,
        '-f',
        input.wavPath,
        '-l',
        input.language,
        '-otxt',
        '-of',
        input.outputBase,
    ];
    if (input.threads !== undefined)
        args.push('-t', String(input.threads));
    args.push(...input.extraArgs);
    return args;
}
function run(command, args, signal, timeoutMs) {
    return new Promise((resolve, reject) => {
        if (signal.aborted) {
            reject(new Error('dsh-voice-greek: cancelled'));
            return;
        }
        let settled = false;
        let timer;
        let failure;
        const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
        let stderr = '';
        const finish = (error) => {
            if (settled)
                return;
            settled = true;
            if (timer !== undefined)
                clearTimeout(timer);
            signal.removeEventListener('abort', onAbort);
            if (error === undefined)
                resolve();
            else
                reject(error);
        };
        const onAbort = () => {
            failure = new Error('dsh-voice-greek: cancelled');
            child.kill('SIGKILL');
        };
        child.stderr.on('data', (chunk) => {
            if (stderr.length < MAX_STDERR)
                stderr += chunk.toString('utf8');
        });
        child.once('error', (error) => {
            finish(new Error(error.code === 'ENOENT'
                ? `dsh-voice-greek: ${command} was not found on PATH; install whisper.cpp or fix cli.command`
                : `dsh-voice-greek: ${command} failed to start: ${error.message}`));
        });
        child.once('close', (code, exitSignal) => {
            if (failure !== undefined) {
                finish(failure);
                return;
            }
            if (code === 0) {
                finish();
                return;
            }
            const detail = stderr.trim().split('\n').slice(-6).join(' | ').slice(0, 600);
            finish(new Error(`dsh-voice-greek: ${command} exited with ${code ?? exitSignal}${detail === '' ? '' : `: ${detail}`}`));
        });
        timer = setTimeout(() => {
            failure = new Error(`dsh-voice-greek: ${command} timed out after ${timeoutMs} ms`);
            child.kill('SIGKILL');
        }, timeoutMs);
        signal.addEventListener('abort', onAbort, { once: true });
    });
}
/**
 * Write the recording to a private temporary directory, run whisper.cpp with
 * `-otxt`, and read the text file it produced. Nothing leaves the machine.
 */
export async function cliTranscript(audio, language, settings, signal, timeoutMs) {
    const directory = await mkdtemp(join(tmpdir(), 'dsh-voice-greek-'));
    try {
        const wavPath = join(directory, 'speech.wav');
        const outputBase = join(directory, 'transcript');
        await writeFile(wavPath, audio, { mode: 0o600 });
        await run(settings.command, buildCliArguments({
            modelPath: settings.modelPath,
            language,
            wavPath,
            outputBase,
            threads: settings.threads,
            extraArgs: settings.extraArgs,
        }), signal, timeoutMs);
        const text = await readFile(`${outputBase}.txt`, 'utf8').catch(() => undefined);
        if (text === undefined) {
            fail(`${settings.command} wrote no ${outputBase}.txt; make sure it accepts -otxt/-of and that cli.extraArgs do not override them`);
        }
        return text;
    }
    finally {
        await rm(directory, { recursive: true, force: true });
    }
}
