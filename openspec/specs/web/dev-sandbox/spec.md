# web/dev-sandbox Specification

## Purpose

Lets developers see and replay the real screens with made-up games, without a server or a real session, in development builds only.

## Requirements

### Requirement: Screens with made-up data
In development builds only, opening the site with `?sandbox=<scenario>` SHALL show the real display, host or player screen fed by a made-up game instead of the server. A scenario SHALL be a timed list of game states, so announcements and animations play as they would in a real game. `role=display|host|player` SHALL choose the screen, defaulting to the scenario's own. Without a scenario name the active scenario SHALL be used. Commands sent from the screen SHALL be accepted and change nothing. Pressing R SHALL replay the scenario, and editing the scenarios SHALL reload the page. The made-up prizes SHALL follow the game's prize rules: shares rounded down to the cent, line leftovers and an unclaimed line prize added to the bingo prize, and bingo leftovers to the host. Production builds SHALL not include the sandbox.

#### Scenario: Five line claims waiting on the TV
- **WHEN** the TV opens `?sandbox=five-line-claims`
- **THEN** it shows the announcement of five line claims waiting for the host, and it stays, with no server game

#### Scenario: Five line winners on the TV
- **WHEN** the TV opens `?sandbox=five-line-winners`
- **THEN** one second later the host's validation arrives and the TV shows the line celebration with the five winners and their cards

#### Scenario: Same scenario on a phone
- **WHEN** a phone opens `?sandbox=five-line-winners&role=player`
- **THEN** it shows the player screen of the first player in the same made-up game

#### Scenario: Production build
- **WHEN** the site is built for production
- **THEN** `?sandbox` is ignored and the normal entry screen is shown

#### Scenario: Claims arriving one by one
- **WHEN** the TV opens `?sandbox=five-line-claims-one-by-second`
- **THEN** a new line claim arrives every second until five players have claimed, and the announcement grows with each name

#### Scenario: Ten bingo claims, then ten winners
- **WHEN** the TV opens `?sandbox=ten-bingo-claims-then-winners`
- **THEN** a bingo claim arrives every second until ten players have claimed, and two seconds after the last one the host's validation arrives and the TV shows the bingo celebration with the ten winners

#### Scenario: Players with several winning cards
- **WHEN** the TV opens `?sandbox=three-players-bingo-cards-3-1-2`
- **THEN** the bingo celebration shows three winners, the first with three winning cards, the second with one and the third with two, each card tagged with its owner and the prize given per card

#### Scenario: Some claims won, others rejected
- **WHEN** the TV opens `?sandbox=line-2-won-1-rejected-then-bingo-1-won-3-rejected`
- **THEN** three line claims arrive one per second, the host's verdict makes two of them win and rejects the other, and after the line celebration four bingo claims arrive and one wins while three are rejected

#### Scenario: Every claim rejected
- **WHEN** the TV opens `?sandbox=line-6-rejected`
- **THEN** six line claims arrive one per second, all six are rejected, and the game goes on with the line still open

#### Scenario: Final prize table cases
- **WHEN** the TV opens a scenario of the results groups, such as `results-share-same-player-wins-line-and-bingo`, `results-no-share-no-line-winner` or `results-rounding-cents-to-game-master`
- **THEN** it shows the finished game straight away with the winning cards and the prize table of that case: ties, several cards per player, the same player winning both figures, no line winner, a Game Master's share or none, and rounding cents going to the Game Master

#### Scenario: Messages overlapping on the TV
- **WHEN** the TV opens a scenario of the overlapping messages group, such as `bingo-claim-during-line-celebration-then-rejected`
- **THEN** a second message arrives while the first is still on screen: a bingo claim during the line celebration, a line claim while a rejection is shown, a claim while the game is paused, a pause or a new ball during the line celebration

### Requirement: Scenario picker
The sandbox SHALL show a small picker in a corner that lists every scenario grouped by theme (line claims, line winners, bingo winners, several cards each, won and rejected, all rejected, results with and without a Game Master's share, results with many winners, overlapping messages, game state) and every role, with a text box that narrows the list to the scenarios whose name or group contains every typed word, and SHALL open the chosen combination when either changes, with a button to replay it. The picker SHALL stay faint until pointed at, so it does not get in the way of the screen, SHALL be hidden and shown again with the H key, and SHALL not be shown at all when the address carries `picker=off`, for clean screenshots.

#### Scenario: Switching scenario
- **WHEN** the developer picks `paused` in the picker while another scenario plays
- **THEN** the page opens `?sandbox=paused` with the same role

#### Scenario: Switching role
- **WHEN** the developer picks `player` in the picker
- **THEN** the same scenario opens on the player screen

#### Scenario: Clean screenshot
- **WHEN** the sandbox is opened with `picker=off`, or the developer presses H
- **THEN** the picker is not shown

#### Scenario: Filtering scenarios
- **WHEN** the developer types `bingo several` in the picker's filter
- **THEN** the list only offers the bingo scenarios with several winning cards each, plus the scenario being shown

### Requirement: Card scanner scenarios
The sandbox SHALL include scenarios that open the host's card scanner on a made-up player with a sample picture of a paper card drawn by the project, so the corner adjustment, the reading progress, the failed reading and the proposal with numbers to check can be seen without a camera.

#### Scenario: Proposal to check
- **WHEN** the host opens the scanner scenario with numbers to check
- **THEN** the paper card form shows the sample card's numbers with the doubtful ones highlighted

#### Scenario: Corner adjustment without a camera
- **WHEN** the host opens the scanner scenario for the corner adjustment on a computer without a camera
- **THEN** the sample picture is shown with the four corner handles

### Requirement: Scenario with many cards
The sandbox SHALL offer a scenario where the player holds six cards during the draw, with different progress on each card, so the card views can be checked in several columns on every screen size.

#### Scenario: Six cards in the sandbox
- **WHEN** the developer opens the six cards scenario as a player
- **THEN** the player follows the draw with six cards and can switch between the carousel, the list and the compact view
