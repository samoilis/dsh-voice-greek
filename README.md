# dsh-voice-greek

Ελληνική αναγνώριση ομιλίας για το **Voice Input** του DeepSeek Harness.

Το DSH έρχεται με έναν μόνο recognizer, το τοπικό **SenseVoice Small**, που δέχεται
`auto / zh / en / yue / ja / ko`. Ελληνικά δεν υπάρχουν ούτε στο μοντέλο ούτε στη λίστα
γλωσσών, οπότε κανένα setting δεν τα ενεργοποιεί.

Αυτό το plugin καταχωρεί έναν επιπλέον recognizer στο ίδιο service
(`ctx.speechToText`) και δηλώνει `el`. Το UI του Voice Input τον εμφανίζει αυτόματα —
δεν χρειάζεται δικό του κουμπί. Ο ήχος πάει σε Whisper, με δύο τρόπους:

| engine       | Πού τρέχει | Τι χρειάζεται |
| ------------ | ---------- | ------------- |
| `openai`     | οποιοδήποτε OpenAI-compatible `/audio/transcriptions` (OpenAI, Groq, faster-whisper server, whisper.cpp server) | κλειδί API στο περιβάλλον του host |
| `whisper-cli`| τοπικό δυαδικό whisper.cpp | `whisper-cli` στο PATH και ένα ggml μοντέλο |

## Build

```bash
pnpm install
pnpm build
pnpm test
```

## Εγκατάσταση στο προφίλ `web`

```bash
dsh plugin --profile web add /home/manolis/code/dsh-voice-greek
```

και πρόσθεσε στο `~/.dsh/profiles/web/cordis.patch.yml` (υπάρχει έτοιμο block στο
[`cordis.patch.example.yml`](cordis.patch.example.yml)):

```yaml
- insert:
    - id: voice-greek-api
      name: dsh-voice-greek
      config:
        providerId: whisper-cloud-el
        displayName: Whisper (Greek, API)
        engine: openai
        languages: [auto, el, en]
        openai:
          baseUrl: https://api.openai.com/v1
          model: gpt-4o-transcribe
          apiKeyEnv: OPENAI_API_KEY
```

Μετά: **restart του DSH** και, στο Plugins → Voice Input, διάλεξε recognizer
«Whisper (Greek, API)» και γλώσσα `el`.

## Κλειδιά και μυστικά

Το κλειδί διαβάζεται από το περιβάλλον της διεργασίας που ξεκινά το DSH
(`OPENAI_API_KEY`, ή ό,τι δηλώσεις στο `apiKeyEnv`). Δεν γράφεται ποτέ στο
`cordis.patch.yml`, δεν περνά στον browser και δεν εμφανίζεται σε μήνυμα λάθους.
Το `openai.apiKey` υπάρχει μόνο για πρόχειρες δοκιμές.

Παραλλαγές:

```yaml
# Groq (δωρεάν επίπεδο, whisper-large-v3)
openai:
  baseUrl: https://api.groq.com/openai/v1
  model: whisper-large-v3
  apiKeyEnv: GROQ_API_KEY
```

## Τοπικό whisper.cpp (χωρίς δίκτυο)

```bash
# παράδειγμα με whisper.cpp build
whisper-cli --help
```

```yaml
- insert:
    - id: voice-greek-local
      name: dsh-voice-greek
      config:
        providerId: whisper-local-el
        displayName: Whisper (Greek, local)
        engine: whisper-cli
        languages: [auto, el, en]
        cli:
          command: whisper-cli
          modelPath: /home/manolis/models/ggml-large-v3-turbo.bin
          threads: 4
```

Το plugin γράφει το WAV σε προσωρινό φάκελο με δικαιώματα `0600`, τρέχει
`whisper-cli -m … -f … -l el -otxt -of …` και διαβάζει το `.txt`. Ο φάκελος
διαγράφεται πάντα στο τέλος. Το UI στέλνει πάντα 16 kHz mono PCM16 WAV, που είναι
ακριβώς η είσοδος του whisper.cpp.

## Δοκιμή χωρίς το GUI

```bash
OPENAI_API_KEY=... node scripts/smoke.mjs cfg.example.json recording.wav el
```

Το `cfg.example.json` είναι το ίδιο αντικείμενο με το `config:` του patch. Η έξοδος
είναι JSON με `text`, `audioSeconds`, `inferenceSeconds`, `wallMs`.

## Ρυθμίσεις

| κλειδί | default | σημασία |
| ------ | ------- | ------- |
| `engine` | `openai` | `openai` ή `whisper-cli` |
| `providerId` | `whisper-cloud-el` / `whisper-local-el` | id στο registry· δύο entries μπορούν να συνυπάρχουν |
| `displayName` | `Whisper (Greek, …)` | όπως εμφανίζεται στο UI |
| `languages` | `[auto, el, en]` | λίστα γλωσσών στο dropdown· το `auto` προστίθεται πάντα |
| `timeoutMs` | `120000` | όριο για ολόκληρη την αναγνώριση (1s–10min) |
| `maxAudioBytes` | `8 MiB` | όριο μεγέθους εγγραφής |
| `openai.baseUrl` | `https://api.openai.com/v1` | χωρίς trailing slash |
| `openai.model` | `whisper-1` | `gpt-4o-transcribe`, `whisper-large-v3`, … |
| `openai.apiKeyEnv` | `OPENAI_API_KEY` | μεταβλητή περιβάλλοντος |
| `openai.prompt` | — | προαιρετικό λεξιλόγιο (π.χ. ονόματα πελατών) |
| `cli.command` | `whisper-cli` | όνομα ή απόλυτο path |
| `cli.modelPath` | — (υποχρεωτικό) | απόλυτο path σε ggml μοντέλο |
| `cli.threads` | — | περνά ως `-t` |
| `cli.extraArgs` | `[]` | προστίθενται στο τέλος |

## Σημειώσεις

- **Η γλώσσα είναι κοινή για όλους τους recognizers.** Το `speech-to-text` entry κρατά
  ένα `language` για όλο το service. Αν διαλέξεις `el`, το SenseVoice δεν μπορεί να
  τρέξει με αυτό· γύρνα σε `en` όταν ξαναδιαλέξεις SenseVoice.
- **Απόρρητο:** με `engine: openai` ο ήχος φεύγει από το μηχάνημα. Με `whisper-cli`
  μένει τοπικά.
- **Λάθη:** κάθε απόρριψη αρχίζει με `dsh-voice-greek:` και λέει τι λείπει (κλειδί,
  μοντέλο, γλώσσα, HTTP status) χωρίς να εκθέτει κλειδιά ή ήχο.
- Ο κώδικας δεν εξαρτάται από το cordis ή τα internals του DSH· δηλώνει μόνο το
  κομμάτι του speech API που χρησιμοποιεί (`src/dsh.ts`).

## Δομή

```
src/index.ts            plugin entry: name, inject, apply
src/config.ts           validation μιας φοράς, στο activation
src/dsh.ts              δομικοί τύποι του speech API
src/wav.ts              έλεγχος RIFF/WAVE και διάρκεια
src/transcript.ts       καθαρισμός κειμένου
src/engines/openai.ts   multipart POST /audio/transcriptions
src/engines/whisper-cli.ts  spawn whisper.cpp, ανάγνωση .txt
```
