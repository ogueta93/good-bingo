# Proposal

## Why

Players can join a session from their phone, but the player screen is still a placeholder, so nobody can play with a phone yet. The server already supports every player action: reserving cards, quick pick, releasing, marking, claiming, resting, renaming and leaving. The missing piece is the screen.

## What Changes

- Replace the player placeholder with a player screen built from the kit-look components, in both looks: with the kit and with CSS only.
- **Card selection**, while card selection is open:
  - quick pick of N random cards;
  - browsing the available cards with filters for favourite numbers, even or odd numbers, last digits and series;
  - reserving specific cards and releasing the player's own cards;
  - seeing how much the player owes the host at the current price.
- **Playing**, during the drawing:
  - the last ball with the roll entrance and the small drum;
  - balls drawn, the prize pool and the board of drawn numbers;
  - the player's cards, with marks shown by the kit's pick marker.
- **Marking:** always manual. Tapping a drawn number marks it, or unmarks it, on every card of the player that has it. There are no automatic marks and no hints about complete figures.
- **Claiming:** line and bingo buttons for each digital card while the figure is open. The player sees the outcome of each claim: pending, valid, rejected, winner. Cards held on paper are shown, but the host claims for them.
- **Results:** when a game finishes, the player sees the settlement on the payout panel, what they won, and their session balance.
- **The player themselves:**
  - rename themselves;
  - rest or stop resting while card selection is open;
  - leave the session for good between games, after confirming.

  Leaving is separate from "leave on this device", which only forgets the access.
- **Kit-look follow-ups:**
  - the large drum spins while a ball is drawn, on host and player screens, as the appearance spec already requires;
  - the Purpose of `web/appearance` is rewritten for the kit-first look.

## Capabilities

### New Capabilities
- `web/player-cards`: choosing cards on the player screen. Quick pick, browsing and filtering the available cards, reserving and releasing them, the card limit and the amount owed.
- `web/player-game`: playing on the player screen:
  - following the draw;
  - manual marking across all of the player's cards;
  - line and bingo claims with their outcomes;
  - the game results for the player.
- `web/player-account`: what players manage about themselves: renaming, resting and leaving the session.

### Modified Capabilities
- `web/appearance` has two requirements changing:
  - "Kit pieces on each screen" also covers the player screen. Its last ball is a kit ball, card marks use the kit's pick marker, and owed amounts carry the kit coin. It also gains a scenario for the large drum spinning.
  - "Accessible controls" gets one exception: numbers on a bingo card need at least 36×44 px instead of 44×44 px, the most a 9-column card fits on a 360 px phone.

## Impact

- **Frontend (`web/`):**
  - new `PlayerScreen` and its sections under `ui/screens/player/`;
  - a `PlayerCommands` application service;
  - domain helpers for the actions each phase allows, card filters and marking across cards;
  - a clickable mode for `CardGrid`;
  - `RoleScreen` routes the player role to the new screen;
  - new Spanish and English messages.
- **Server and protocol:** no changes. Every player command already exists and is authorized for the player role.
- **Specs:** the Purpose of `openspec/specs/web/appearance/spec.md` is edited directly. A delta cannot carry it.
- **Tests:** domain, application and UI tests for the player screen, after human approval.
