# Design

## Context

Today the display speaks through `BallCaller` (application), which queues `Phrase`s and sends them to the `Speaker` port. The `Speaker` is implemented by `WebSpeechSpeaker` over `speechSynthesis`.

`DisplayScreen.svelte` turns session updates into `Callout`s with `callouts()` and `holdRejections()` from `domain/callouts.ts`. `voice-phrases.ts` turns those into localized text, and `VoiceControl.svelte` is the speaker button. The button's state lives in the `VoiceState` observable: `unavailable | off | needsActivation | on`. The on/off choice is stored by `LocalStorageVoicePreference` under `good-bingo.voice.v1`.

The draw animation on the display is timed by three shared constants:
- `spinOnNewBall`: the drum spins for 1800 ms.
- `BALL_LEAVES_DRUM_MS`: the ball leaves the drum at 1650 ms and then grows for 0.5 s.
- `BALL_SHOWN_MS`: the ball is revealed on the board at 2150 ms. Reduced motion reveals it at once.

The display waits for players in the `cardSelection` phase (`InviteView`), draws in `drawing`, and shows the settlement in `finished`.

The user has already chosen every sound by ear:
- Voices: Piper `es_ES-davefx-medium` and Kokoro `bm_george`.
- Special-number phrases and claim phrases: listed in the delta spec.
- Freesound CC0 effects:
  - 634197 Bingo Spinner;
  - 260778 Rolling Ball Loop;
  - 411462 Bubble Pop;
  - 835112 Fail Sound;
  - 221567 cheering and clapping crowd 2;
  - 162458 Gewonnen2.
- CC0 music:
  - OpenGameArt `bossa-nova`, `mad-bossa`, `shop-theme` and `two-left-socks`;
  - Freesound 659889 and 789403.

## Goals / Non-Goals

**Goals:**
- Replace speech synthesis with recorded clips, keeping the existing callout rules: no replay on reconnect, rejections held while claims wait, and newer balls superseding queued ones.
- Add draw effects in step with the existing animation, claim-outcome effects, and background music outside drawing (one random looping track with a change-track button), all behind the one speaker button.
- Keep the hexagonal split:
  - the domain decides *what* to announce;
  - the application sequences sounds;
  - an adapter plays them.
- Make the clips reproducible from a script in the repo.

**Non-Goals:**
- Sound on host or player devices.
- Automatic track rotation.
- Saying player names.
- Special-number animations. These are a separate, later change; this one only adds the voice phrase.
- Recording a human voice.

## Decisions

### 1. Sound catalogue as domain data, clips as assets
A new `domain/sounds.ts` defines a `Sound` union. Each entry has a kind and the data it needs:
- `ball(number)`;
- `claimed(figure)`;
- `won(figure)`;
- `rejected(figure)`;
- `effect(name)`, with names `drum`, `roll`, `pop`, `fail`, `lineWon` and `bingoWon`;
- `music(track)`.

A pure function maps a `Sound` and a `Locale` to an asset key, for example `es/ball-22` or `effects/pop`. Voice clips live under `web/src/assets/sound/voice/{es,en}/`. Effects and music live under `web/src/assets/sound/{effects,music}/`.

The UI layer resolves keys to URLs with `import.meta.glob('…/*.mp3', { query: '?url', import: 'default', eager: true })`. This gives hashed URLs that work with `base: './'` on GitHub Pages and keeps the files out of the main bundle.

*Alternative:* keep the text phrases in Paraglide and synthesize them at run time. Rejected because the voice quality depends on the TV.

### 2. `AudioPlayer` port replaces `Speaker`
The port is:

```ts
interface AudioPlayer {
  readonly available: boolean;
  needsActivation(): boolean;
  play(url: string, options?: { volume?: number }): Promise<void>; // resolves when finished or failed
  loop(url: string, volume: number): void;                         // one track repeated; replaces the current one
  stopLoop(fadeMs: number): void;
  stopAll(): void;
}
```

The adapter `BrowserAudioPlayer` uses `HTMLAudioElement`s, with one element per playing clip and one looping element for the music. `available` checks that `Audio` exists. `needsActivation` keeps today's `navigator.userActivation` check. Clips are preloaded lazily: the display warms the current locale's clips on first render with `preload="auto"` on a hidden set, so the first call does not stutter.

*Alternative:* the Web Audio API with decoded buffers gives tighter timing but needs fetching and decoding about 200 files. `HTMLAudioElement` is enough at the ~100 ms precision we need.

### 3. `DisplaySound` application service replaces `BallCaller`
It keeps `BallCaller`'s structure: the state observable, `turnOn`, `turnOff`, and a voice queue where a new ball drops queued balls. It adds two things:
- `effect(name)` plays immediately, outside the voice queue, so the drum and roll overlap the animation. Claim-outcome effects are queued with their phrases as one item: the effect starts with the first phrase at volume 0.3, and rises back to full volume over 400 ms when the last phrase ends. The queue moves on once the effect ends.
- `backgroundMusic(on: boolean)` starts or stops the music. Starting picks one track with an injected random source and loops it. `nextTrack()` switches to a different random track. The service exposes a `musicPlaying` observable, so the UI can show the change-track button.

`turnOn` plays the `pop` effect as the confirmation, replacing the "Voz activada" phrase. `turnOff` stops everything. The `VoiceState` type and the `VoicePreference` port and storage key stay as they are, so a device that had the voice muted stays muted.

### 4. Timing the draw sounds
A new `drawSounds(drawnCount)` helper in `ui/screens/shared/` is used only by the display's `DrawView`. It follows the same pattern as `spinOnNewBall`. On growth of the drawn list it schedules:
- `drum` at 0 ms;
- `roll` at `BALL_LEAVES_DRUM_MS`;
- `pop` at `BALL_SHOWN_MS`.

The ball call is no longer queued the moment the ball arrives. `DisplayScreen` delays ball sounds until the reveal by passing them to `DisplaySound` with a `delayMs` of `BALL_SHOWN_MS`. Under reduced motion the delay is 0 and the drum and roll are skipped. If a newer ball arrives first, the pending timers are cleared, matching `revealedBalls`.

### 5. Claim announcements without names
`domain/callouts.ts` keeps its callouts. A new pure function `announcements(callouts)` collapses them into `Sound`s:
- `claim` callouts become one `claimed(figure)` per figure;
- `won` becomes a `backed` announcement: the `lineWon` or `bingoWon` effect under the `won(figure)` phrase;
- released rejections become one `backed` announcement: the `fail` effect under one `rejected(figure)` phrase per figure.

The on-screen announcements (`FloatingAnnouncement`) still use the callouts with nicknames. `groupedByFigure` and the `Intl.ListFormat` joining in `DisplayScreen` go away.

### 6. Background music trigger and change-track button
`DisplayScreen` calls `backgroundMusic(on)`. Music is on when the phase is `cardSelection`, `paused` or `finished`, the session is not closed and the display is online, so it does not keep playing while the display shows the disconnected state. `DisplaySound` waits until the voice queue is empty before starting the music, so in a finished game the win phrase and applause play first. A new `TrackControl` button (`PixelIcon` with a skip icon) sits next to `VoiceControl` in the display top bar and is rendered only while `musicPlaying` is true. The playlist volume is about 0.35 against 1.0 for the voice and effects, and the music fades out over 800 ms.

### 7. Asset generation script
`tools/sound/generate.py` builds every clip and is run by hand. It comes with `tools/sound/requirements.txt` (`piper-tts`, `kokoro-onnx` and `soundfile`; pinned) and a README.
- It downloads the two voice models and the CC0 sources into an ignored cache.
- It writes voice clips from a phrase table: 90 balls and 6 claim phrases per language.
- It trims and levels the effects to fit the animation:
  - drum about 1.7 s;
  - roll about 0.5 s;
  - pop about 0.3 s;
  - fail about 2 s;
  - line jingle uncut (about 4 s), so the line celebration is shortened to 4.5 s to end with it;
  - applause 8 s, as long as the bingo celebration.
- It encodes the clips as mono MP3 at 64 kbps through libsndfile (no ffmpeg), and the music as stereo VBR around 100 kbps (quality 0.6), enough for background music on a TV and about 30 % smaller than 140 kbps.
- It writes `web/src/assets/sound/CREDITS.md`.

The voice texts are written without exclamation marks, as chosen by ear. MP3 plays in every TV browser we target.

### 8. Removals
The following are removed:
- `WebSpeechSpeaker`;
- the `Speaker` port;
- `voice-phrases.ts`;
- the `call_*` and `voice_ready` messages in both locales.

`voice_on_button`, `voice_off_button` and `voice_label` are reworded from "voz" to "sonido".

### 9. Music and volume panel
`DisplaySound` keeps a `mix` observable with `{ voice, effects, music }` levels from 0 to 1, stored by a new `MixPreference` port. The `LocalStorageMixPreference` adapter keeps them under `good-bingo.mix.v1`. Levels apply as follows:
- voice clips play at `voice`;
- effects play at `effects`, and backing effects at `0.3 × effects` before rising to `effects`;
- the music loop plays at `MUSIC_VOLUME × music`, and the new `AudioPlayer.loopVolume(volume)` changes it while it plays.

Track choice changes as follows:
- `chooseTrack(track)` switches to the track while music plays, or remembers it for the next start.
- `stepTrack(±1)` moves through `TRACKS` in order and wraps around.
- `nextTrack()` and its random pick are removed.

The UI changes as follows:
- `TrackControl` becomes a music button: a redrawn hand-made pixel `music` icon (two beamed eighth notes) that is always shown while sound is available.
- The button opens `SoundPanel`, a `Dialog` with a track list (`◀` / `▶` and one row per track), and three `RangeField` sliders.
- `RangeField` is a new reusable neon range input.

## Risks / Trade-offs

- **Asset weight (about 3 MB voice and 8–12 MB music)** → only the display loads them. Music is streamed per track rather than preloaded, and voice clips are fetched for the current locale only.
- **Autoplay on smart TVs** → this is the same constraint as today. The glowing button asks for one tap, and the music starts after it.
- **Timer drift between the effects and the CSS animation** → both start from the same session update. A drift of 50–100 ms is not noticeable for these sounds.
- **Generated clip quality varies (TTS artefacts on some numbers)** → the script is re-runnable, and a sample page lets us review all 180 clips before committing.
- **Players lose hearing their name called** → this is the user's choice. Names stay visible in the floating announcement.
