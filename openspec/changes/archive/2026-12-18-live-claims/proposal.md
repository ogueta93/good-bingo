# Proposal

## Why

The game is meant to be played in one room, and claiming should feel like a real bingo hall. Today it doesn't, in four ways:
- the server stops players from marking numbers that have not come out;
- the claim buttons are always there;
- a wrong claim is silently rejected without the host ever seeing it;
- bingo can be claimed before the line.

In a hall, people mark their own cards and may mark them wrong. They shout when their card looks complete. The caller checks the card out loud and either pays or calls the claim wrong, and the line always comes before the bingo.

## What Changes

- **Marking:** a player may mark any number of their own digital cards, drawn or not.
- **Claim buttons from the player's own marks:**
  - while the line is open, a floating "¡Línea!" button appears for a card whose marks complete a row;
  - once the line has been won, a floating "¡Bingo!" button appears for a card whose marks cover all 15 numbers.

  The buttons react to marks, not to drawn balls, so a wrongly marked card still shows the button.
- **BREAKING (rules):** bingo cannot be claimed while the line is open. The server rejects it with a new error.
- **BREAKING (rules):** a claim is never rejected silently.
  - Every claim waits for the host with a verdict computed by the server: **correct** if the card really has the figure with balls drawn at the moment of the claim, regardless of marks, otherwise **incorrect**.
  - The host sees the verdict at once on their panel.
- **Host:**
  - **can award only correct claims;** trying to award an incorrect one is refused.
  - **can discard a claim** with a new reject command. The claim becomes rejected, and once no claims are waiting, the game resumes as usual.
- **Everyone sees a discarded wrong claim:**
  - the player's card shows the claim was not correct, and they can keep playing and claim again later;
  - the display shows that the claim was not correct;
  - the voice says so.
- **BREAKING (protocol):** the version goes from 4 to 5:
  - claim views carry the verdict (`correct`);
  - there is a new `rejectClaim` command and a new `claimRejected` event;
  - there are new error codes `line_still_open` and `claim_not_correct`;
  - the `number_not_drawn` error is no longer produced.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bingo/claims`:
  - marking any number of the card;
  - claims always wait for the host with a verdict;
  - bingo only after the line;
  - only correct claims can win;
  - the host can reject a claim.
- `server/realtime-protocol`:
  - the claim verdict in views and events;
  - the reject command and its event;
  - the new error codes;
  - protocol version 5.
- `web/player-game`:
  - free marking;
  - floating claim buttons driven by the player's marks;
  - the outcome of a rejected claim.
- `web/host-claims`:
  - the verdict on every waiting claim;
  - only correct claims are selectable;
  - discarding incorrect claims;
  - host claims for paper cards go through the same verdict.
- `web/display-screen`: the announcement that a claim was not correct.
- `web/ball-calling`: saying aloud that a claim was not correct.

## Impact

- **Rust:**
  - `bingo-domain`: marks, the claim book, the game and the session;
  - `bingo-protocol`: the views, events, commands and error codes, regenerated for the web;
  - `bingo-application`: the service, notices and views;
  - the server tests and the web transcript fixtures.
- **Web:**
  - the session reducer for the new event;
  - the player DrawingView and OwnCard, with a new floating claim bar;
  - the host ClaimBanner, FigureClaims, Arbitration and the paper card claim form;
  - the display ClaimAnnouncement;
  - callouts and voice phrases;
  - the messages in Spanish and English.
- **Persistence:** saved journals replay with the new rules. Past claims that were auto-rejected replay as waiting claims with an incorrect verdict. Saved sessions are short-lived game nights, so no migration is planned.
