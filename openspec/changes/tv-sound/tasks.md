# Tasks

## 1. Sound assets

- [x] 1.1 Add `tools/sound/` with `generate.py`, pinned `requirements.txt` and a README.
  - The script downloads the Piper `es_ES-davefx-medium` and Kokoro `bm_george` models and the CC0 effect and music sources into an ignored cache.
  - Verify: running it on a clean checkout produces the files below without manual steps.
- [x] 1.2 Generate the voice clips under `web/src/assets/sound/voice/{es,en}/` from the phrase table: 90 balls with digits and the 7 special phrases, plus 6 claim phrases per language. All texts have no exclamations, as in the delta spec. Verify: 192 MP3 files exist and the sample page lists them all.
- [x] 1.3 Trim, level and encode the 6 effects (`drum`, `roll`, `pop`, `fail`, `lineWon`, `bingoWon`) to the durations in design §7, and the 6 music tracks, under `web/src/assets/sound/{effects,music}/`. Verify: the durations printed by the script match the design.
- [x] 1.4 Generate `web/src/assets/sound/CREDITS.md` with the source URL, author and licence of every asset, plus the voice models. Verify: each of the 12 source sounds and both voices appears.
- [x] 1.5 Build a review page with all clips and publish it for the user to listen to. Regenerate any clip they flag. Verify: the user approves the clips.

## 2. Domain and application

- [x] 2.1 Add `domain/sounds.ts` with the `Sound` union, the clip key mapping per locale and `announcements(callouts)`, which collapses claims, wins and rejections into sounds as in design §5. Verify: `npm run check` passes.
- [x] 2.2 Replace the `Speaker` port with the `AudioPlayer` port in `application/ports.ts`. Verify: `npm run check` reports only the call sites updated in the next tasks.
- [x] 2.3 Replace `BallCaller` with `DisplaySound`:
  - the state observable;
  - `turnOn` with the pop confirmation;
  - `turnOff`;
  - the voice queue with ball superseding and per-sound delays;
  - immediate effects;
  - background music: one random looping track, started only once the voice queue is empty;
  - `nextTrack()`, which always picks a different track;
  - a `musicPlaying` observable.

  Verify: `npm run check` passes.
- [x] 2.4 Add the `BrowserAudioPlayer` adapter on `HTMLAudioElement`, with a looping music track, fade-out and stop-all. Remove `WebSpeechSpeaker`. Wire it in `main.ts` and `ui/services.ts`. Verify: the app starts in dev and `npm run check` passes.

## 3. Display UI

- [x] 3.1 Add the clip URL resolver with `import.meta.glob` and warm the current locale's voice clips when the display renders. Verify: the dev build serves the clips with hashed URLs under `base: './'`.
- [x] 3.2 Add `drawSounds` and use it in the display's `DrawView`.
  - Normal motion: drum at 0 ms, roll at `BALL_LEAVES_DRUM_MS`, pop at `BALL_SHOWN_MS`.
  - Reduced motion: only the pop.

  Verify: by ear in the sandbox, the sounds line up with the animation.
- [x] 3.3 Update `DisplayScreen` to send `announcements()` to `DisplaySound`, with ball calls delayed until the reveal, and to drive `backgroundMusic` from phase (`cardSelection`, `paused`, `finished`), closed and online. Remove `groupedByFigure` and `voice-phrases.ts`. Verify: by ear, music plays in card selection, in a pause and after the win applause, and fades when drawing starts. Claims and wins sound as specified.
- [x] 3.4 Add the `TrackControl` change-track button next to `VoiceControl`, shown only while music plays, with `change_track_button` messages in es and en. Verify: tapping it switches to a different track.
- [x] 3.5 Update `VoiceControl` to toggle all sound.
  - Reword `voice_on_button`, `voice_off_button` and `voice_label` to "sonido" / "sound" in both locales.
  - Remove the `call_*` and `voice_ready` messages.

  Verify: `npm run check` passes and the glow-to-activate flow still works on a fresh profile.
- [x] 3.6 Rebuild and republish the Cloudflare tunnel build for the user's manual review. Verify: the tunnel serves the new bundle and the TV plays sound after one tap.

## 3b. Music and volume panel

- [x] 3.7 Add the `MixPreference` port and `LocalStorageMixPreference` adapter. Add the `mix` observable and `setLevel()`, and apply the levels to the voice, effects, backing effects and music, with the new `AudioPlayer.loopVolume`. Verify: by ear, moving a slider changes the matching sound only.
- [x] 3.8 Replace `nextTrack()` with `chooseTrack()` and `stepTrack()`, where a track chosen while no music plays starts next time. Verify: in the sandbox, previous and next wrap around, and a pick while drawing plays at the next pause.
- [x] 3.9 Redraw the music icon. Add `RangeField` and `SoundPanel`, the dialog with tracks and sliders, opened from the music button, with es and en messages. Verify: the panel works on the TV in both languages, and the volumes survive a reload.
- [x] 3.10 Rebuild and republish the Cloudflare tunnel build. Verify: the tunnel serves the new bundle.

## 3c. Playtest adjustments

- [x] 3.11 Regenerate the win effects at full length (line jingle uncut, applause 8 s) and shorten the line congratulations to 4.5 s. Verify: each winning sound lasts as long as its congratulations.
- [x] 3.12 After a rejected claim, only unmark the wrongly marked numbers and never mark drawn numbers for the player. Verify: a card with a missed drawn number keeps it unmarked after the rejection.

## 4. Tests (only after the user approves the implementation)

- [x] 4.0 Update the Rust tests for the mark correction (`game_corrections`, claims) and the display tests for the 4.5 s line congratulations.

- [x] 4.1 Unit tests for `domain/sounds.ts`:
  - clip keys per locale, including special numbers;
  - `announcements()` for a single claim, simultaneous claims, a win, a rejection with nobody winning, and a rejection while another claim wins.
- [x] 4.2 Unit tests for `DisplaySound`, written against a fake `AudioPlayer`:
  - the activation states;
  - mute stops everything;
  - a newer ball supersedes a queued ball;
  - a phrase is followed by its effect;
  - the music starts with one random looping track only after the voice queue empties;
  - `chooseTrack()` and `stepTrack()` wrap around, and a choice made while no music plays is used at the next start;
  - mix levels apply to the voice, effects, backing and music, and are saved;
  - the music fades out when it is switched off.
- [x] 4.3 Replace the `WebSpeechSpeaker` and `BallCaller` tests with `BrowserAudioPlayer` tests, and update the display screen tests:
  - draw effect timing with fake timers;
  - no sounds on reconnect;
  - music in card selection, pause and finished, and none while drawing;
  - the music button opens the panel, and its sliders and track list work;
  - no sound on host or player screens.
- [x] 4.4 Run `npm test`, `npm run check` and `openspec validate tv-sound`, and fix any failures. Verify: all green.

## Workflow follow-up

- After approval: commit on `feature/tv-sound`, merge into `develop`, archive the change, then merge `develop` into `main`.
