# Proposal

## Why

When the host closes the session today, the TV only says "session closed" and the night ends flat. The evening deserves a finale: a show on the TV that hands out tongue-in-cheek awards drawn from what really happened during the session, and crowns the top 3, so the group ends laughing together.

## What Changes

- The session keeps a few new facts about how each player behaved during each finished game: wrong claims, numbers the host's corrections unmarked, claims made 3 or more balls after the figure was complete, cards the player released, numbers the player unmarked, and games sat out resting.
- A catalogue of 22 humorous awards, each computed from the session's finished games, with a rule that says when nobody qualifies:
  - from existing data: El Afilalápices (most lines), Rey/Reina del Cartón (most bingos), El Mecenas (most spent), ONG del Bingo (worst balance), El Pulpo (most cards in one game), El Francotirador (best winnings for what was spent), Fiel pero Gafe (played every game, won nothing), Speedy González (bingo of the fastest game), Paciencia de Santo (bingo of the slowest game), El Gafe Oficial (longest run of games without a prize), Racha de Fuego (longest run of games with a prize), Compartir es Vivir (most prizes shared in a tie), El Ludópata (most cards over the session), El Rácano (always one card while others played more), Cazador de Botes (biggest single prize), El Cartón Maldito (card played most without ever winning, and who played it);
  - from the new facts: Pinocho (most wrong claims), El Miope del Año (most numbers unmarked by corrections), La Siesta (most late claims), El Indeciso (most cards released), El del Cafelito (most games resting), Dedo Nervioso (most numbers unmarked).
- When the host closes a session that has at least one finished game, the server draws at random up to 8 awards among those that have a winner (awards nobody earned never enter the draw) and fixes their order. Every screen receives the same gala.
- **TV**: after closing, the display plays a full-screen Las Vegas cabaret awards gala: an intro with curtains, spotlights and marquee bulbs; then one screen per award with title, explanation, a drum-roll reveal of the winner and confetti; varied transitions between screens; each screen advances by itself after about 8 seconds; it ends on the podium of the top 3 (3rd, 2nd, then 1st), which stays on screen.
- **TV sound**: a cabaret music track during the gala, a drum roll before each reveal and a fanfare on each winner. All CC0, picked by the user from candidates.
- **TV sound for special numbers**: each special number scene (15, 22, 25, 33, 69, 88, 90) gets its own sound effects, timed to its animation: a smooch and a wolf whistle for 15, three quick quacks for 22, sleigh bells and "ho ho ho" for 25, a choir for 33, "oh là là" for 69, a "woo hoo" for 88, and the lever, spinning reels, stopping reels, jackpot and coins for 90. All CC0, picked by the user.
- **Players**: when the session closes, every player gets a notice that stays until they close it, inviting them to watch the TV.
- Out of scope: host controls to skip or replay gala screens, awards across sessions, showing awards on the host and player screens.

## Capabilities

### New Capabilities

- `bingo/session-awards`: the behaviour facts recorded per game, the award catalogue with its qualification rules, and the random draw of the gala awards and podium when the session closes.
- `web/awards-gala`: the TV awards gala after the session closes: intro, award screens, transitions, timing, podium.

### Modified Capabilities

- `web/display-sound`: the gala music, drum roll and fanfare.
- `web/special-number-animations`: the scenes play their own sound effects.
- `web/player-game`: the notice that the session has closed and the gala begins on the TV.

## Impact

- Rust: `bingo-domain` (game behaviour facts, game records, awards module, `Session::close` draws the gala with the random source), `bingo-application` (close command with recorded randomness, gala view, journal version for old closes), `bingo-protocol` (gala views, `PROTOCOL_VERSION` 10); generated TypeScript types.
- Web: new gala components on the display, player closed-session notice, localization (es/en) of 22 awards, new audio assets and credits, dev sandbox scenario for the gala.
- Stored data: no migration. Behaviour facts are rebuilt by replaying the journal. Sessions closed before this change have no gala.
