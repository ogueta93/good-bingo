# Proposal

## Why

The TV already says the traditional phrase of the seven special numbers, but nothing on screen marks those moments. A short pixel-art animation over the board when "Los dos patitos" comes out gives the game the fun and the Vegas show feel of a real bingo hall, and lets people who cannot hear the TV join the joke.

## What Changes

- When a special number is drawn, the display plays a short pixel-art animation over the board, in the app's neon Vegas pixel style. It lasts about three seconds.
  - **15 La niña bonita / Young and keen**: a little girl with pigtails and a bow waves a giant lollipop among hearts and sparkles.
  - **22 Los dos patitos / Two little ducks**: two ducklings in sunglasses strut in with plain money bags and throw banknotes in the air.
  - **25 Navidad / Duck and dive**: a pine tree with blinking neon lights and a slot-machine star, presents with coins and falling snow.
  - **33 La edad de Cristo / All the threes**: a long-haired, bearded man who looks a bit like Jesus but is clearly not him, in Vegas style (sunglasses, a flashy outfit), with a halo, wings and rays of light, ascends to the sky having a great time.
  - **69 El divertido / Either way up**: a "69" under a disco ball turns half a turn and still reads 69, with confetti.
  - **88 Las dos gordas / Two fat ladies**: two cheerful round showgirls with feather boas and headdresses dance side by side and form "88". Affectionate, never mocking.
  - **90 El abuelo / Top of the shop**: a grandpa with a cane and sunglasses pulls a slot machine lever, three 7s come up and coins pour out.
- The animation starts just before the voice says the phrase. It waits for the ball to reach the board and then for the moment in the clip where the phrase starts, in the display's language. It plays even when the sound is off, at the same moment.
- A new ball ends an animation still on screen. With reduced motion, the scene is shown still, without movement.
- Only the TV shows the animations. Host and player screens do not.
- The sound generation script measures where each special phrase starts in its voice clip and writes that timing as generated data.
- Sandbox scenarios preview each animation on the TV.
- The ducklings are built first and shown to the user for approval before the other six are drawn.

## Capabilities

### New Capabilities
- `web/special-number-animations`: the pixel-art scenes shown on the display for special numbers, when they start and end, and how reduced motion affects them.

### Modified Capabilities

None. The drawn ball, the board and the voice keep their current behaviour; the animations are added on top.

## Impact

- **Web application**:
  - New pixel-art scenes and an overlay component on the TV draw view.
  - A small domain module that says which numbers are special and when their scene starts.
  - Generated phrase timing data next to the voice clips.
  - Sandbox scenarios.
- **Tools**: `tools/sound/generate.py` measures the phrase start of each special ball clip. It does not regenerate the clips.
- **Backend and protocol**: no change.
- **Dependencies**: none. The scenes reuse the app's SVG pixel renderer and CSS animations.
