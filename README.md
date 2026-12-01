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

## Εγκατάσταση από το GitHub

Το repository είναι έτοιμο πακέτο: το `package.json` δηλώνει `dsh.bundle` και το
`cordis.patch.yml` που συνοδεύει το πακέτο προσθέτει αυτόματα το row του recognizer.
Το μεταγλωττισμένο `lib/` είναι μέσα στο repository, οπότε η εγκατάσταση **δεν**
χρειάζεται build, TypeScript ή approve-builds.

```bash
dsh plugin --profile web add https://github.com/samoilis/dsh-voice-greek
```

Σε Windows (PowerShell) η ίδια εντολή:

```powershell
dsh plugin --profile web add https://github.com/samoilis/dsh-voice-greek
```

Το `github:samoilis/dsh-voice-greek` λειτουργεί επίσης. Χρησιμοποίησε τη μορφή
`https://…`· η μορφή `git@github.com:samoilis/…` θέλει SSH κλειδί στη μηχανή, αλλιώς
το git μπορεί να περιμένει credentials.

Μετά την εγκατάσταση:

1. Ενεργοποίησε το **Voice Input** από το **Plugins** αν δεν είναι ήδη ενεργό — είναι
   προαιρετικό experimental bundle του DSH και παρέχει το service `speechToText` που
   περιμένει αυτό το plugin. Χωρίς αυτό το row μένει `pending` και ο recognizer δεν
   εμφανίζεται.
2. Κάνε **restart του DSH** (το bundle μπαίνει στη λίστα του profile και το patch
   εφαρμόζεται στην εκκίνηση).
3. Βάλε το κλειδί στο περιβάλλον της διεργασίας που ξεκινά το DSH
   (`OPENAI_API_KEY`, ή ό,τι δηλώνει το `apiKeyEnv`).
4. Plugins → Voice Input: διάλεξε recognizer «Whisper (Greek, API)» και γλώσσα `el`.

Αν το profile σου έχει ήδη χειροκίνητο insert με id `voice-greek-api` από παλιότερη
οδηγία, σβήσε το πριν την εγκατάσταση — το bundle προσθέτει πλέον το ίδιο row.

### Απαιτήσεις

- Node.js `>= 24` (ό,τι ζητά και το DSH).
- `pnpm` στο PATH. Το `dsh plugin` τρέχει pnpm· αν λείπει, το DSH τυπώνει
  «pnpm was not found».
- `git` στο PATH (Git for Windows αρκεί).
- Για `engine: openai`, κλειδί API και δίκτυο. Για `whisper-cli`, τοπικό μοντέλο.

## Build

```bash
pnpm install
pnpm build     # γράφει το lib/ που είναι committed στο repository
pnpm test
```

Άλλαξες κάτι στο `src/`; τρέξε `pnpm build` και commit και το `lib/`, αλλιώς όποιος
εγκαθιστά από το GitHub παίρνει παλιό κώδικα.

## Εγκατάσταση από τοπικό checkout

Για ανάπτυξη, δείξε απευθείας τον φάκελο — το αποτέλεσμα είναι το ίδιο bundle:

```bash
pnpm install && pnpm build
dsh plugin --profile web add /home/manolis/code/dsh-voice-greek
```

## Προσαρμογή ρυθμίσεων

Το bundle ορίζει λογικές προεπιλογές (OpenAI, `gpt-4o-transcribe`). Για να τις αλλάξεις,
γράψε στο `~/.dsh/profiles/web/cordis.patch.yml` μια **override** για το row (το config
αντικαθίσταται ολόκληρο, οπότε βάλε όλα τα κλειδιά) ή πρόσθεσε δεύτερο row με άλλο
`providerId`. Έτοιμα παραδείγματα έχει το
[`cordis.patch.example.yml`](cordis.patch.example.yml):

```yaml
# Groq αντί για OpenAI
- id: voice-greek-api
  config:
    providerId: whisper-cloud-el
    displayName: Whisper (Greek, API)
    engine: openai
    languages: [auto, el, en]
    openai:
      baseUrl: https://api.groq.com/openai/v1
      model: whisper-large-v3
      apiKeyEnv: GROQ_API_KEY
```

## Κλειδιά και μυστικά

Το κλειδί διαβάζεται από το περιβάλλον της διεργασίας που ξεκινά το DSH
(`OPENAI_API_KEY`, ή ό,τι δηλώνεις στο `apiKeyEnv`) τη στιγμή του ηχογραφήματος.
Γι' αυτό όρισέ το **πριν** την εκκίνηση· αν το αλλάξεις, κάνε restart του DSH για να
το δει η διεργασία. Δεν γράφεται ποτέ στο `cordis.patch.yml`, δεν περνά στον browser
και δεν εμφανίζεται σε μήνυμα λάθους. Το `openai.apiKey` υπάρχει μόνο για πρόχειρες
δοκιμές.

Ο launcher του DSH διαβάζει και δύο προαιρετικά αρχεία `.env` (όχι του repo):
το `%USERPROFILE%\.dsh\.env` (ή `~/.dsh/.env`) και το `.env` του φακέλου απ' όπου
ξεκινάς το DSH. Η κληρονομημένη μεταβλητή περιβάλλοντος κερδίζει πάντα τα αρχεία.

**Windows — ο ευκολότερος τρόπος:**

```powershell
# μια φορά, για όλα τα επόμενα ξεκινήματα (user scope)
setx OPENAI_API_KEY "sk-..."
```

και μετά **πλήρες restart του DSH** (όχι μόνο κλείσιμο παραθύρου· βγες από το tray
ή κάνε sign out αν δεν το δει). Αν το DSH ξεκινά από terminal, μπορείς και προσωρινά:

```powershell
$env:OPENAI_API_KEY = "sk-..."
dsh web
```

Ή γράψε `OPENAI_API_KEY=sk-...` στο `C:\Users\<user>\.dsh\.env` (μία γραμμή,
χωρίς quotes) και κάνε restart — το διαβάζει ο launcher `dsh` στην εκκίνηση.

Έλεγχος: αν λείπει, το πρώτο ηχογράφημα αποτυγχάνει με
`dsh-voice-greek: no API key: set OPENAI_API_KEY …`.

## Τοπικό whisper.cpp (χωρίς δίκτυο)

```bash
# παράδειγμα με whisper.cpp build
whisper-cli --help
```

```yaml
# πρόσθεσε δεύτερο row στο cordis.patch.yml του profile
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

## Αν κολλήσει η εγκατάσταση

- **«pnpm was not found»** — εγκατέστησε pnpm (π.χ. `corepack enable pnpm`) και ξανατρέξε.
- **Κολλάει στο «Corepack is about to download pnpm…»** — το corepack κατεβάζει pnpm από
  το npm registry· έλεγξε δίκτυο/proxy, ή εγκατέστησε pnpm πρώτα και ξανατρέξε.
- **Σταμάτησε με «plugin command failed»** — το μήνυμα δείχνει διαδρομή λογ (π.χ.
  `…/profiles/web/.plugin-manager/logs/operation-…/pnpm.log`)· εκεί φαίνεται η πραγματική
  αιτία (δίκτυο, δικαιώματα, git).
- **«dsh: pnpm printed nothing for 600000ms and was terminated»** — το pnpm έμεινε
  σιωπηλό 10 λεπτά και το DSH το σκότωσε· δεν φταίει το πακέτο. **Πρώτα έλεγξε την
  command line**: αν τελειώνει με `--registry=https://github.com/<repo>/`, το registry
  είναι λάθος — το GitHub URL πάει ως *spec* του πακέτου, και το registry μένει
  `https://registry.npmjs.org/` (ή κάποιο πραγματικό mirror). Με λάθος registry το pnpm
  ζητά `…/<repo>/is-number`, παίρνει 404/retries και το supply-chain check
  (`Verifying lockfile against supply-chain policies`) αποτυγχάνει ή κρεμιέται.
  Δες και `pnpm config get registry` μέσα στο profile. Αν δεν είναι αυτό, δοκίμασε:
  1. Πρόσθεσε `trustLockfile: true` στο `~/.dsh/profiles/web/pnpm-workspace.yaml`
     (παραλείπει τον έλεγχο για αυτό το profile) και ξαναδοκίμασε. Βγάλε το μετά.
  2. Σκότωσε τυχόν leftover: `Get-Process pnpm -ErrorAction SilentlyContinue | Stop-Process -Force`.
  3. Τρέξε το ίδιο χειροκίνητα μέσα στο profile, χωρίς το όριο των 10 λεπτών, για να
     δεις πού σταματά:
     `cd $env:USERPROFILE\.dsh\profiles\web; pnpm add https://github.com/samoilis/dsh-voice-greek --reporter=append-only`.
  4. Αντ' αυτού κάνε `git clone https://github.com/samoilis/dsh-voice-greek C:\src\dsh-voice-greek`
     και εγκατέστησε τον φάκελο (`dsh plugin --profile web add C:\src\dsh-voice-greek`
     ή το path στο πεδίο εγκατάστασης του GUI) — έτσι το pnpm δεν χρειάζεται git fetch.
- **Δεν εμφανίζεται ο recognizer μετά το restart** — έλεγξε ότι το bundle μπήκε:
  `dsh --profile web --dump-config` πρέπει να δείχνει row `voice-greek-api`, και το
  `~/.dsh/profiles/web/package.json` να έχει το `dsh-voice-greek` στη λίστα
  `dsh.profile.bundles`. Αν το row είναι `disabled: true`, ενεργοποίησέ το από
  Plugins.
- **Διπλό row / duplicate** — αν υπάρχει χειροκίνητο insert με id `voice-greek-api` στο
  profile patch, σβήσε το (το bundle το προσθέτει μόνο του).
- **«pending (waiting for service: speechToText)»** — το Voice Input bundle δεν είναι
  ενεργό. Ενεργοποίησέ το από Plugins και κάνε restart· τότε το service υπάρχει και το
  row ενεργοποιείται.

## Δομή

```
package.json            manifest + δήλωση dsh.bundle
cordis.patch.yml        bundle layer: το row του recognizer
lib/                    μεταγλωττισμένο output (committed: τρέχει χωρίς build)
src/index.ts            plugin entry: name, inject, apply
src/config.ts           validation μιας φοράς, στο activation
src/dsh.ts              δομικοί τύποι του speech API
src/wav.ts              έλεγχος RIFF/WAVE και διάρκεια
src/transcript.ts       καθαρισμός κειμένου
src/engines/openai.ts   multipart POST /audio/transcriptions
src/engines/whisper-cli.ts  spawn whisper.cpp, ανάγνωση .txt
```
