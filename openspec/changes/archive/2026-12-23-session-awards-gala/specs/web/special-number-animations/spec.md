## ADDED Requirements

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
