# Proposal

## Why

The TV display calls the game with the browser's speech synthesis, so the voice depends on whatever voices the TV ships with. Some TVs have no Spanish voice at all, and the robotic delivery does not feel like a bingo hall. The display is also silent apart from the voice. A real bingo has the drum rattling, a recognisable caller, the traditional phrases for special numbers and music while people take their seats.

## What Changes

- **BREAKING (behaviour)**: the display calls the game with pre-recorded clips instead of speech synthesis.
  - Spanish uses the Piper voice `es_ES-davefx-medium` (CC0). English uses the Kokoro voice `bm_george` (Apache-2.0). The display's language picks the voice.
  - Each ball is called as number and digits, for example "Cuarenta y dos. Cuatro, dos".
- The display says the traditional phrase after seven special numbers: 15, 22, 25, 33, 69, 88 and 90.
  - In Spanish the phrases are the usual ones in Spain.
  - In English they are the traditional British calls.
- Claim announcements become fixed phrases without player names: claimed, correct and not correct, for line and for bingo. Names stay visible on screen.
- Sound effects on the display:
  - the drum rattling while it spins;
  - the ball rolling out and growing;
  - a pop when the ball lands on the board;
  - a "wah-wah" when claims are rejected and nobody won;
  - a jingle when a line is won and applause when a bingo is won.
- Background music: whenever no balls are being drawn (waiting for the game, paused or finished), the display plays one CC0 track picked at random from six, in a loop. A change-track button next to the speaker button switches to another random track. The music fades out while balls are drawn, so the numbers can be heard.
- The existing speaker button turns all display sound on and off: voice, effects and music. Host and player devices stay silent.
- Speech synthesis is removed: the Web Speech adapter and the spoken message strings go.
- A reproducible generation script in the repo produces the clips and trims and levels the effects and music. A credits file records the source and licence of every asset.

## Capabilities

### New Capabilities
- `web/display-sound`: sound effects tied to the display's draw and claim moments, the background music, and the change-track button.

### Modified Capabilities
- `web/ball-calling`: changes in three ways.
  - Balls, claims and wins are called with recorded clips, with special-number phrases and fixed claim phrases without names.
  - The speaker button covers all display sound.
  - The no-speech-synthesis case disappears.
- `web/display-screen`: the line congratulations last four and a half seconds instead of six, so they end with the line jingle.
- `bingo/claims`: after a rejected claim, only wrongly marked numbers are unmarked; drawn numbers left unmarked stay unmarked.

## Impact

- **Web application**:
  - `BallCaller` and the `Speaker` port are replaced by an audio-clip based announcer and an audio player port.
  - `WebSpeechSpeaker` is removed and a new browser audio adapter is added.
  - `voice-phrases.ts` maps callouts to clips.
  - `DisplayScreen` and `DrawView` trigger effects and music.
  - `VoiceControl` toggles all sound.
- **Messages**: the `call_*` and `voice_ready` strings are removed.
- **Assets**: new audio files (MP3) are served with the web build, about 3 MB of voice clips plus the music tracks. They are loaded only by the display.
- **Tooling**: a Python generation script under `tools/` (Piper, Kokoro, soundfile). It is not needed at build or run time; the generated files are committed.
- **Licences**: every asset is CC0 or Apache-2.0-generated output, so the public repository and GitHub Pages can ship them without attribution duties. Credits are kept anyway.
