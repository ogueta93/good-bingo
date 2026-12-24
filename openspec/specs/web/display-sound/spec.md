# web/display-sound Specification

## Purpose

Sound for the display (TV) mode: recorded ball and claim calls, draw and outcome effects, background music when no balls are drawn, and a music and volume panel. Host and player devices stay silent.

## Requirements

### Requirement: Only the display makes sound
Only the display role SHALL play sound. Host and player screens SHALL stay silent. All display sound SHALL follow the display's speaker button: the voice, the sound effects and the background music. Sounds SHALL be played from files that ship with the app. No audio or text SHALL be sent to any service.

#### Scenario: Player device
- **WHEN** a ball is drawn while a player has the game open on their phone
- **THEN** the phone plays no sound

#### Scenario: Display muted
- **WHEN** the display's sound is off and a ball is drawn
- **THEN** no effect, voice or music plays

### Requirement: Draw sound effects
When the display's sound is on and a new ball is drawn, the display SHALL play three sounds in step with the draw animation:
- a drum rattling while the drum spins;
- a rolling ball while the ball comes out and grows;
- a short pop when the ball lands on the number board.

The ball SHALL then be called aloud. When the person prefers reduced motion, the ball appears at once: the display SHALL play only the pop and then call the ball. Balls already drawn when the display connects or reconnects SHALL NOT play effects.

#### Scenario: New ball
- **WHEN** the sound is on and the host draws ball 42
- **THEN** the display plays the drum rattle while the drum spins
- **AND** it plays the rolling sound while the ball grows
- **AND** it plays a pop when 42 lights up on the board
- **AND** it then says "Cuarenta y dos. Cuatro, dos"

#### Scenario: Reduced motion
- **WHEN** the sound is on, the person prefers reduced motion and ball 7 is drawn
- **THEN** the display plays only the pop and says "Siete"

### Requirement: Claim outcome sound effects
When the display's sound is on, it SHALL play:
- a winning jingle when a line is won;
- cheering and applause when a bingo is won;
- a disappointed "wah-wah" when the host has rejected claims and nobody won the figure.

The effect SHALL start together with its phrase, play quietly under the voice while the phrase is said, and return to full volume once the voice ends. The disappointed effect SHALL be played once per announcement, under the rejection phrases, and only when no claim is left waiting.

#### Scenario: Line won
- **WHEN** the sound is on and the line is resolved with a winner
- **THEN** the winning jingle starts quietly while the display says "Línea correcta. Seguimos para bingo."
- **AND** the jingle returns to full volume when the phrase ends

#### Scenario: Bingo won
- **WHEN** the sound is on and the bingo is resolved with a winner
- **THEN** cheering and applause start quietly while the display says "El bingo es bueno. Enhorabuena al ganador."
- **AND** the applause returns to full volume when the phrase ends

#### Scenario: Rejected with nobody winning
- **WHEN** the sound is on and the host rejects the only line claim waiting
- **THEN** the "wah-wah" plays once, quietly under "La línea no es correcta. Seguimos jugando."

#### Scenario: Rejected while another claim wins
- **WHEN** the sound is on, two line claims wait, the host rejects one and resolves the line with the other
- **THEN** the display plays the winning jingle and no "wah-wah"

### Requirement: Background music
While the display's sound is on and no balls are being drawn, the display SHALL play background music. That covers waiting for the game to start, a paused game and a finished game. When the music starts, the display SHALL play the track chosen in the music panel, or one picked at random when none was chosen. It SHALL repeat that track in a loop until the track is changed or the music stops. The music SHALL stop with a short fade as soon as balls are drawn. In a finished game it SHALL start only after the win phrases and effects have played. The music SHALL be quieter than the voice and the effects.

The playlist SHALL contain six tracks:
- "8bit Bossa Nova"
- "Mad Bossa"
- "Shop Theme"
- "Two Left Socks"
- "Short Elevator Music Loop"
- "Electro Swing Vinyl Sound Music (Step to It)"

#### Scenario: Waiting for players
- **WHEN** the display's sound is on and the game is still in card selection
- **THEN** a track plays and repeats when it ends

#### Scenario: Game starts
- **WHEN** music is playing and the host starts drawing balls
- **THEN** the music fades out

#### Scenario: Game paused
- **WHEN** the host pauses the game
- **THEN** a track picked at random starts, and it fades out when drawing resumes

#### Scenario: Game finished
- **WHEN** the bingo is won and the game finishes
- **THEN** the display says the win phrase and plays the applause, and then a track picked at random starts

#### Scenario: Muting with music playing
- **WHEN** music is playing and someone taps the speaker button
- **THEN** the music stops at once

### Requirement: Music and volume panel
The display SHALL show a music button next to the speaker button whenever the device can play audio. The button SHALL open a panel with two parts:
- **Music**: the six tracks, with the one playing marked, plus previous and next buttons. The buttons SHALL move through the list in order and wrap around at either end.
- **Volume**: three sliders, for the voice, the effects and the music, each from 0% to 100%.

Choosing a track SHALL switch to it at once when music is playing. Otherwise it SHALL be the track that starts the next time music plays.

A volume change SHALL apply at once to the music playing and to every sound played after it. The volumes SHALL be remembered on that device, and SHALL start at 100%.

#### Scenario: Choosing a track
- **WHEN** "Shop Theme" is playing and someone picks "Mad Bossa" in the panel
- **THEN** "Mad Bossa" starts playing in a loop at once

#### Scenario: Next track wraps around
- **WHEN** the last track of the list is playing and someone taps next
- **THEN** the first track of the list starts playing

#### Scenario: Choosing while balls are drawn
- **WHEN** balls are being drawn and someone picks "Two Left Socks"
- **THEN** no music starts, and "Two Left Socks" plays when the music next starts

#### Scenario: Turning the music down
- **WHEN** music is playing and someone moves the music slider to 30%
- **THEN** the music gets quieter at once, and the voice and effects keep their volume

#### Scenario: Silent voice
- **WHEN** the voice slider is at 0% and a ball is drawn
- **THEN** the draw effects play and the ball is not heard

#### Scenario: Volumes remembered
- **WHEN** the effects slider is set to 50% and the display is reloaded
- **THEN** the effects slider still shows 50%

### Requirement: Free licensed sounds
Every voice clip, effect and music track SHALL be in the public domain (CC0) or generated by software whose licence allows redistributing its output without conditions. The repository SHALL keep a credits file listing each sound's source, author and licence.

#### Scenario: Auditing a sound
- **WHEN** someone looks up the source of the applause effect
- **THEN** the credits file gives its source page, author and CC0 licence

### Requirement: Gala sound

While the display plays the awards gala and its sound is on, it SHALL play:
- a cabaret music track of its own, not one of the six game tracks, from the intro until the podium has been revealed, and the track SHALL go on looping while the podium stays;
- a drum roll during the suspense before each award's winners are revealed and before the first place of the podium;
- a short fanfare when the winners of an award are revealed;
- cheering and applause when the first place of the podium is revealed.

The game background music SHALL not play during the gala. The gala sounds SHALL follow the speaker button and the volume mix like every other display sound, and SHALL follow the licence and credits rule of the display sounds.

#### Scenario: Drum roll and fanfare
- **WHEN** an award screen of the gala reveals its winners with sound on
- **THEN** a drum roll plays during the suspense and a fanfare plays on the reveal

#### Scenario: Sound off
- **WHEN** the display's sound is off during the gala
- **THEN** the gala plays silently

### Requirement: One music track at a time
At most one music track SHALL sound at any moment. Starting a track, or switching sound off, while another fades out SHALL silence the one fading at once. A voice call interrupted by the system SHALL NOT block the following calls or the music.

#### Scenario: Gala after background music
- **WHEN** the host closes the session with the gala while background music plays on the display
- **THEN** only the gala track is heard, and switching sound off leaves the display silent
