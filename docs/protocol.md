# Protocol

How a client talks to the server. The exact shape of every message is in [`web/src/lib/protocol`](../web/src/lib/protocol) as TypeScript types, generated from [`crates/bingo-protocol`](../crates/bingo-protocol/src).

All messages are JSON. Amounts are integers in cents.

## Getting a token

Every device needs a token, which it gets over HTTP from an allowed origin.

| Request | Body | Answer |
| --- | --- | --- |
| `POST /api/sessions` | `priceCents`, `linePercentage`, `bingoPercentage`, `series`, `currency`, `rounding` | `gameCode`, `hostCode`, `token` |
| `POST /api/sessions/join` | `code`, `role` and what the role needs | `token`, `role`, `player` |
| `GET /health` | | Status 200 when the server and its storage work |

`role` is `display`, `host` or `player`. A host also sends `hostCode`; a player sends `nickname`, or `linkCode` to take over a player who is already in the session.

An error is answered with `{ "code": "nickname_taken", "message": "…" }` and a matching HTTP status.

## Connecting

Open a WebSocket to `/api/ws` and identify the device within 10 seconds:

```json
{ "type": "hello", "protocolVersion": 13, "token": "…" }
```

The server answers with a `snapshot`, or with a `rejected` message without request id and closes the connection.

## Messages from the server

| Type | Meaning |
| --- | --- |
| `snapshot` | Everything the role can see. It replaces what the client had |
| `event` | Something changed. It is applied to the last snapshot |
| `probabilities` | Chances of winning after a ball. Only for displays |
| `accepted` / `rejected` | Answer to a command, with its `requestId`. A rejection has a `code` |
| `heartbeat` | Sent every 25 seconds. After a minute of silence, the connection is dead |

Another snapshot can arrive at any time, for example when the next game opens.

A snapshot has a `public` part, the same for everyone except for what a role must not know, plus `ownCards` for players and `host` for hosts. The verdict of a claim, `correct`, is `null` for players and displays while the claim waits.

## Commands

```json
{ "type": "command", "requestId": 7, "command": { "type": "mark", "card": 12, "number": 45 } }
```

`requestId` is chosen by the client and must not repeat within a connection. Displays cannot send commands.

### Players

| Command | What it does |
| --- | --- |
| `reserveCard`, `releaseCard` | Takes or gives back a card |
| `quickPick` | Takes `count` random cards |
| `mark`, `unmark` | Marks a number on one of their cards |
| `claim` | Claims `line` or `bingo` with a card |
| `renamePlayer`, `setCardStyle`, `setResting`, `removePlayer` | Change themselves, or leave for good |

### Hosts

Hosts can also send `quickPick`, `releaseCard`, `claim` and the last row above for any player.

| Command | What it does |
| --- | --- |
| `changeConfiguration`, `setExtraPot`, `addSeries` | Prepare the next game |
| `addPlayer`, `setPaid`, `releaseRestingCards`, `generateLinkCode` | Manage players |
| `registerPhysicalCard`, `releasePaperCard` | Paper cards, as 3 rows of 9 cells |
| `startDrawing`, `drawBall`, `setAutoDraw`, `pause`, `resume` | Run the draw |
| `setPlayerStage` | Shows or hides the drum and the board on every player's screen, at any moment |
| `resolve`, `rejectClaim` | Decide the claims of a figure |
| `openNextGame`, `abortGame`, `correctWinners` | Move between games |
| `closeSession`, `closeSessionWithGala` | End the session |
| `regenerateHostCode` | Changes the code and disconnects the other hosts |

## Events

| About | Events |
| --- | --- |
| Players | `playerJoined`, `playerLeft`, `playerExpelled`, `playerRenamed`, `playerConnection`, `playerLinked`, `playerPaidChanged`, `playerRestingChanged`, `playerCardCount`, `cardStyleChanged` |
| Cards | `cardsAvailable`, `cardsUnavailable` |
| Draw | `drawingStarted`, `ballDrawn`, `gamePaused`, `gameResumed`, `autoDrawChanged`, `playerStageChanged` |
| Claims | `claimSubmitted`, `claimRejected`, `figureResolved` |
| Games and session | `configurationChanged`, `extraPotChanged`, `gameFinished`, `gameCorrected`, `gameAborted`, `nextGameOpened`, `sessionClosed` |
| Only the player concerned | `ownCardAdded`, `ownCardRemoved`, `changedByHost` |
| Only the player concerned and hosts | `numberMarked`, `numberUnmarked` |
| Only hosts | `heldCardAdded`, `heldCardRemoved`, `suggestedWinners`, `linkCodeGenerated`, `hostCodeChanged` |

## Errors

| When | Codes |
| --- | --- |
| Access | `invalid_code`, `invalid_token`, `unauthenticated`, `unsupported_version`, `forbidden` |
| Limits | `rate_limited`, `server_full`, `session_full`, `card_limit_exceeded` |
| Invalid data | `malformed_message`, `invalid_value`, `invalid_price`, `invalid_distribution`, `invalid_series_count`, `invalid_interval`, `invalid_quick_pick_count`, `invalid_nickname`, `nickname_taken`, `invalid_card`, `invalid_layout` |
| Wrong moment | `invalid_session_state`, `session_closed`, `selection_closed`, `game_paused`, `claims_pending`, `drum_empty` |
| Cards | `unknown_card`, `card_unavailable`, `not_enough_available_cards`, `card_not_owned`, `card_held`, `number_not_on_card`, `physical_card_not_markable`, `series_generation_failed` |
| Players and payments | `unknown_player`, `player_not_resting`, `player_resting`, `player_paid`, `nothing_to_pay`, `no_players_paid`, `no_cards_sold` |
| Claims | `card_under_review`, `host_only_claim`, `figure_closed`, `line_still_open`, `invalid_claim`, `claim_not_correct`, `no_winners_selected`, `invalid_winner` |
| Server | `storage_error`, `internal_error` |

`invalid_token` means that the device lost its access and has to join again. After `unsupported_version`, the site has to be reloaded.

## Limits

- Messages up to 64 KB.
- Commands in bursts of 100, and then 5 per second for each device.
- 10 connections for each token; opening another closes the oldest.
- 10 wrong codes per minute for each client address.
