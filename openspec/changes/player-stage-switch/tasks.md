## 1. Server

- [x] 1.1 Add the command, the event and the public view field to `bingo-protocol`, and raise `PROTOCOL_VERSION`
- [x] 1.2 Keep the choice in the session service, on by default, only for hosts and until the session is closed
- [x] 1.3 Regenerate the TypeScript types

## 2. Web

- [x] 2.1 Apply the event in the session state, and add the host action and command
- [x] 2.2 Add the switch, with its icon and messages in both languages, to the host's game box in every phase
- [x] 2.3 Remove the player's game box while it is off, give its space to the cards and move the not taking part notice
- [x] 2.4 Add a sandbox scenario with the box off
- [x] 2.5 Check the host's title row and the player's cards at 320, 360 and 390 px wide, sideways and on a desktop

## 3. Claim review speed

- [x] 3.1 Flatten the layout around the cards of the claim review, keeping its look, including several columns on wide screens
- [x] 3.2 Measure opening, rejecting and resolving with one, two and six cards, and the other places that show cards in nested grids
- [x] 3.3 Offer the user a check on their Xiaomi 15S with Brave; they approved the change without it

## 4. Docs

- [x] 4.1 Update `docs/protocol.md` and `docs/user-guide.md`
- [x] 4.2 Ask the user for approval

## 5. Tests (after approval)

- [x] 5.1 Server: permissions, closed session, broadcast, new connections and replay, including journals stored before this change
- [x] 5.2 Regenerate the web fixtures
- [x] 5.3 Web: session state, host switch, and player screen with the box off and on again
- [x] 5.4 Browser test that opens the review and rejects a claim within the time limits
- [x] 5.5 Run every test and check
