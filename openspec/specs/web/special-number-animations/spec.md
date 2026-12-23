# web/special-number-animations Specification

## Purpose

Short pixel-art scenes that the display (TV) plays over the board when a special bingo number is drawn, in step with the voice saying its traditional phrase.

## Requirements

### Requirement: A scene for each special number
When ball 15, 22, 25, 33, 69, 88 or 90 is drawn, the display SHALL play that number's scene over the number board, in the app's neon pixel-art style. Each scene SHALL last about three seconds and then go away. Other numbers SHALL show no scene.

| Ball | Phrase (es / en) | Scene |
|---|---|---|
| 15 | La niña bonita / Young and keen | a little girl with pigtails and a bow waving a giant lollipop, with hearts and sparkles |
| 22 | Los dos patitos / Two little ducks | two ducklings in sunglasses with money bags, throwing banknotes |
| 25 | Navidad / Duck and dive | a pine tree with blinking neon lights and a slot-machine star, presents with coins, falling snow |
| 33 | La edad de Cristo / All the threes | a long-haired, bearded man in Vegas style who looks a bit like Jesus without being him, with a halo, wings and rays of light, ascending to the sky having fun |
| 69 | El divertido / Either way up | a "69" under a disco ball that turns half a turn and still reads 69, with confetti |
| 88 | Las dos gordas / Two fat ladies | two cheerful round showgirls with feather boas and headdresses dancing side by side, forming "88" |
| 90 | El abuelo / Top of the shop | a grandpa with a cane and sunglasses pulling a slot machine lever, three 7s and a shower of coins |

#### Scenario: Two little ducks
- **WHEN** ball 22 is drawn
- **THEN** the display shows the two ducklings in sunglasses throwing banknotes over the board
- **AND** about three seconds later the scene is gone

#### Scenario: Ordinary number
- **WHEN** ball 23 is drawn
- **THEN** no scene is shown

### Requirement: The scene starts with the phrase
A scene SHALL start a moment (under half a second) before the voice says the phrase: once the ball has landed on the board, just before the time the display's voice takes to reach the phrase in that ball's call, in the display's language. The scene SHALL play at that moment whether the sound is on or off.

#### Scenario: In step with the voice
- **WHEN** the sound is on, the display is in Spanish and ball 22 is drawn
- **THEN** the ducklings appear just before the voice says "Los dos patitos", after "Veintidós. Dos, dos"

#### Scenario: Sound off
- **WHEN** the sound is off and ball 90 is drawn
- **THEN** the grandpa scene still plays, at the moment the phrase would be said

### Requirement: Only new balls play a scene
Only a ball drawn while the display is watching SHALL play a scene. Balls already drawn when the display connects or reconnects SHALL NOT play one. A new ball SHALL end a scene still on screen.

#### Scenario: Reconnecting
- **WHEN** the display reconnects and ball 88 is the last ball drawn
- **THEN** no scene is shown

#### Scenario: Next ball comes first
- **WHEN** the scene for 69 is still on screen and the next ball is drawn
- **THEN** the scene goes away at once

### Requirement: Scenes do not hide the game
A scene SHALL cover only the board area and SHALL NOT take input. Floating announcements and the congratulations SHALL stay above it.

#### Scenario: Claim during a scene
- **WHEN** the scene for 15 is playing and a player claims line
- **THEN** the claim announcement is shown above the scene

### Requirement: Reduced motion
When the person prefers reduced motion, the display SHALL show the scene still, without movement, for the same time.

#### Scenario: Still scene
- **WHEN** the person prefers reduced motion and ball 25 is drawn
- **THEN** the Christmas tree scene appears without moving and goes away about three seconds later

### Requirement: Only the display shows scenes
Host and player screens SHALL NOT show the special number scenes.

#### Scenario: Player phone
- **WHEN** ball 33 is drawn while a player has the game open on their phone
- **THEN** the phone shows no scene

### Requirement: Scene sounds
While the display's sound is on, each special number scene SHALL play its own short sound effects, timed to its animation:

| Ball | Sounds |
|---|---|
| 15 | a smooch when the girl appears, then a wolf whistle |
| 22 | up to three quick quacks as the ducklings walk in |
| 25 | sleigh bells when the tree appears, then "ho ho ho" |
| 33 | a short choir as he starts ascending |
| 69 | "oh là là" right after the sign pops in |
| 88 | a "woo hoo" when the ladies start dancing |
| 90 | the lever when the grandpa pulls it, the reels spinning, the reels stopping, a jackpot jingle on the three 7s and coins pouring out |

The sounds SHALL fit within the scene and SHALL stop when the scene ends, also when a new ball ends it early. They SHALL follow the speaker button and the effects volume like every other display sound, and SHALL follow the licence and credits rule of the display sounds.

#### Scenario: Slot machine
- **WHEN** ball 90 is drawn with sound on
- **THEN** the lever, the spinning reels, the stopping reels, the jackpot jingle and the coins are heard in step with the grandpa scene

#### Scenario: Sound off
- **WHEN** ball 22 is drawn with sound off
- **THEN** the ducklings scene plays silently

#### Scenario: Next ball comes first
- **WHEN** the scene for 90 is cut short by the next ball
- **THEN** the scene's sounds still to come are not played
