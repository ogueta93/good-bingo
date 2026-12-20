# web/ball-calling Specification

## Purpose

Defines how the display calls the game aloud: new balls, claims and wins spoken with the device's own speech synthesis in the screen's language, and how people turn the voice on and off.

## Requirements

### Requirement: Calling balls aloud
When the voice is on, the display SHALL speak each new ball once, as it appears. It SHALL say the number and then its digits, for example "Forty-two. Four, two" in English or "Cuarenta y dos. Cuatro, dos" in Spanish. A one-digit number SHALL be said once. The voice SHALL speak the language of the display's interface. Balls already drawn when the display connects or reconnects SHALL NOT be spoken.

#### Scenario: New ball
- **WHEN** the voice is on in Spanish and the host draws ball 42
- **THEN** the display says "Cuarenta y dos. Cuatro, dos"

#### Scenario: Reconnecting mid-game
- **WHEN** the display reconnects after 30 balls have been drawn
- **THEN** it does not speak those 30 balls, and speaks the next new ball

#### Scenario: Language change
- **WHEN** the display's language is changed to English
- **THEN** the next ball is called in English

### Requirement: Calling claims and wins aloud
When the voice is on, the display SHALL say:
- each new claim, with the player's name and the figure;
- the winners' names, when a figure is resolved;
- that the claims the host rejected were not correct, all together, once no claim is left waiting.

A new ball SHALL NOT interrupt a sentence being spoken: sentences SHALL be spoken in order.

#### Scenario: Claim
- **WHEN** the voice is on and Ana claims line
- **THEN** the display says that Ana claims line

#### Scenario: Win
- **WHEN** the voice is on and bingo is resolved with Ana as the winner
- **THEN** the display says that the bingo goes to Ana

#### Scenario: Wrong claim
- **WHEN** the voice is on and the host rejects Ana's line claim, the only one waiting
- **THEN** the display says that Ana's line was not correct

#### Scenario: Wrong claim while others wait
- **WHEN** the voice is on, Ana and Leo claim line, the host rejects Ana's claim and then resolves the line with Leo
- **THEN** the display says that the line goes to Leo and does not mention Ana

### Requirement: Turning the voice on and off
The display SHALL have a single speaker button in its top bar to turn the voice on and off: a speaker with sound waves when the voice is on and a muted speaker when it is off. The choice SHALL be remembered on that device. Browsers only allow sound after a person interacts with the page. When the voice is on but sound is not yet allowed, the button SHALL glow to ask for one tap, and the voice SHALL start after it. If the device has no speech synthesis, the display SHALL offer no voice button. Speech SHALL happen on the device only; no text or audio SHALL be sent to any service.

#### Scenario: First use on a TV
- **WHEN** the display opens with the voice on and the browser has not allowed sound yet
- **THEN** the speaker button glows asking for a tap, and the next ball is called after the tap

#### Scenario: Muting
- **WHEN** someone taps the speaker button while the voice is on
- **THEN** the display stops speaking at once, the button shows the muted speaker, and it stays silent after a reload

#### Scenario: No speech on the device
- **WHEN** the display runs on a browser without speech synthesis
- **THEN** no voice button is shown and the game is shown as usual
