# Proposal

## Why

Some Game Masters want the room to follow the draw on the TV, with phones only for the cards. Today every player's phone shows the game box with the drum or the board, and only the player can hide it.

Besides, on the Game Master's phone the claim review takes seconds to open, and rejecting or accepting a claim takes seconds to show. The whole room waits meanwhile.

## What Changes

- The Game Master can turn the players' game box, with the drum and the board, on or off for everyone at any moment until the session is closed. It starts on.
- While it is off, players have no game box and no way to bring it back, and their cards take its space.
- The choice belongs to the session: it reaches every phone at once, stays from game to game and survives a server restart.
- The claim review opens, rejects and resolves without noticeable delay on phones, looking the same as now.
- **BREAKING**: the protocol version goes up, so open sites are asked to reload.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/host-game-control`: a switch for the players' game box.
- `web/player-game`: the game tab without the game box.
- `web/host-claims`: how fast the claim review responds.
- `server/realtime-protocol`: the command, the event and the public view field.

## Impact

- Server: `bingo-protocol` and `bingo-application`. The rules in `bingo-domain` do not change.
- Web: host game box, player game tab, session state, one icon, messages in both languages and a sandbox scenario.
- Web: layout styles of the claim review.
- Docs: `docs/protocol.md` and `docs/user-guide.md`.
