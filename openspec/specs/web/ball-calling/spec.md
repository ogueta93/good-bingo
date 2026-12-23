# web/ball-calling Specification

## Purpose

Defines how the display calls the game aloud: new balls, claims and wins spoken with the device's own speech synthesis in the screen's language, and how people turn the voice on and off.

## Requirements

### Requirement: Calling balls aloud
When the sound is on, the display SHALL call each new ball once, right after it lands on the number board. It SHALL use a recorded voice in the display's language:
- Spanish: a Spain-Spanish male voice.
- English: a British male voice.

The call SHALL say the number and then its digits, for example "Cuarenta y dos. Cuatro, dos" or "Forty-two. Four, two". A one-digit number SHALL be said once. Seven special numbers SHALL end with their traditional phrase, said in a flat tone without exclaiming:

| Number | Spanish | English |
|---|---|---|
| 15 | La niña bonita | Young and keen |
| 22 | Los dos patitos | Two little ducks |
| 25 | Navidad | Duck and dive |
| 33 | La edad de Cristo | All the threes |
| 69 | El divertido | Either way up |
| 88 | Las dos gordas | Two fat ladies |
| 90 | El abuelo | Top of the shop |

Balls already drawn when the display connects or reconnects SHALL NOT be called. When a newer ball arrives before an older ball's call has started, only the newer ball SHALL be called.

#### Scenario: New ball
- **WHEN** the sound is on in Spanish and the host draws ball 42
- **THEN** the display says "Cuarenta y dos. Cuatro, dos"

#### Scenario: Special number
- **WHEN** the sound is on in Spanish and the host draws ball 22
- **THEN** the display says "Veintidós. Dos, dos. Los dos patitos."

#### Scenario: Special number in English
- **WHEN** the sound is on in English and the host draws ball 88
- **THEN** the display says "Eighty-eight. Eight, eight. Two fat ladies."

#### Scenario: Reconnecting mid-game
- **WHEN** the display reconnects after 30 balls have been drawn
- **THEN** it does not call those 30 balls, and calls the next new ball

#### Scenario: Language change
- **WHEN** the display's language is changed to English
- **THEN** the next ball is called with the English voice

### Requirement: Calling claims and wins aloud
When the sound is on, the display SHALL announce claims and wins with fixed recorded phrases that do not name players. Names remain visible on screen. The phrases are:

| Moment | Line | Bingo |
|---|---|---|
| A claim arrives | "Han cantado línea." / "Someone's called a line." | "Han cantado bingo." / "Someone's called bingo." |
| The figure is won | "Línea correcta. Seguimos para bingo." / "The line is good. Now playing for bingo." | "El bingo es bueno. Enhorabuena al ganador." / "The bingo is good. Congratulations to the winner." |
| Rejected and nobody won | "La línea no es correcta. Seguimos jugando." / "The line is not correct. Play on." | "El bingo no es válido. Seguimos jugando." / "The bingo is not valid. Play on." |

A claim SHALL be announced only when no other claim of the same figure was already waiting: claims that arrive together, or while another claim of that figure waits, are announced once. The rejection phrase SHALL be said once per figure, and only when no claim is left waiting and the figure was not won. A new ball SHALL NOT interrupt a phrase being said: phrases SHALL be said in order. Claim, win and rejection phrases SHALL take priority over ball calls: a ball being called SHALL be cut off, and a ball not yet called SHALL NOT be called.

#### Scenario: Claim
- **WHEN** the sound is on in Spanish and Ana claims line
- **THEN** the display says "Han cantado línea."

#### Scenario: Two claims at once
- **WHEN** the sound is on and Ana and Leo claim bingo in the same update
- **THEN** the display says "Han cantado bingo." once

#### Scenario: Claim while another waits
- **WHEN** the sound is on, Ana's bingo claim is waiting and Leo claims bingo a second later
- **THEN** the display does not say "Han cantado bingo." again

#### Scenario: Claim while a ball is called
- **WHEN** the display is saying "Cuarenta y dos. Cuatro, dos" and Ana claims line
- **THEN** the ball call stops at once and the display says "Han cantado línea."

#### Scenario: Claim before a ball is called
- **WHEN** ball 42 was just drawn and has not been called yet, and Ana claims line
- **THEN** the display says "Han cantado línea." and does not call ball 42

#### Scenario: Win
- **WHEN** the sound is on in Spanish and bingo is resolved with Ana as the winner
- **THEN** the display says "El bingo es bueno. Enhorabuena al ganador."

#### Scenario: Wrong claim
- **WHEN** the sound is on in Spanish and the host rejects Ana's line claim, the only one waiting
- **THEN** the display says "La línea no es correcta. Seguimos jugando."

#### Scenario: Wrong claim while others wait
- **WHEN** the sound is on, Ana and Leo claim line, the host rejects Ana's claim and then resolves the line with Leo
- **THEN** the display says "Línea correcta. Seguimos para bingo." and does not say the rejection phrase

### Requirement: Turning the voice on and off
The display SHALL have a single speaker button in its top bar to turn all of its sound on and off: the voice, the sound effects and the background music. It shows a speaker with sound waves when the sound is on and a muted speaker when it is off. The choice SHALL be remembered on that device. When the sound is turned on, a short confirmation sound SHALL play.

Browsers only allow sound after a person interacts with the page. When the sound is on but not yet allowed, the button SHALL glow to ask for one tap, and sound SHALL start after it. If the browser cannot play audio, the display SHALL offer no speaker button.

#### Scenario: First use on a TV
- **WHEN** the display opens with the sound on and the browser has not allowed sound yet
- **THEN** the speaker button glows asking for a tap, and the next ball is called after the tap

#### Scenario: Muting
- **WHEN** someone taps the speaker button while the sound is on
- **THEN** the display stops the voice, effects and music at once
- **AND** the button shows the muted speaker
- **AND** it stays silent after a reload

#### Scenario: No speech on the device
- **WHEN** the display runs on a browser without speech synthesis but able to play audio
- **THEN** the speaker button is shown and the game is called with the recorded voice

#### Scenario: No audio on the device
- **WHEN** the display runs on a browser that cannot play audio
- **THEN** no speaker button is shown and the game is shown as usual
