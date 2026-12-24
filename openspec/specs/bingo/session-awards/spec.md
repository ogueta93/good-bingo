# bingo/session-awards Specification

## Purpose

Humorous awards for the end of a session, computed from what happened during its finished games, and the gala drawn from them when the host closes the session.

## Requirements

### Requirement: Behaviour facts of each game

While a game is played, the session SHALL record for each player:
- **wrong claims**: claims the player made that were incorrect when made;
- **corrected numbers**: numbers unmarked on the player's cards by the correction that follows a rejected claim;
- **late claims**: correct claims the player made when 3 or more balls had been drawn since that card first had the figure complete;
- **released cards**: cards the player released themselves during card selection;
- **unmarked numbers**: numbers the player unmarked themselves on their cards;
- **rested**: whether the player was resting when the drawing started.

Only claims made by the player count, not claims made by the host. When the game finishes, these facts SHALL become part of its game record, and a correction of the game SHALL keep them. The facts of an aborted game SHALL be discarded with it. Facts SHALL only cover finished games of the current session.

#### Scenario: Late claim counted
- **WHEN** a player's card completes the line with the 20th ball and the player claims the line after the 23rd ball has been drawn
- **THEN** that claim counts as one late claim for the player

#### Scenario: Prompt claim not counted
- **WHEN** a player claims the line 2 balls after the card completed it
- **THEN** the claim is not a late claim

#### Scenario: Wrong claim and its correction counted
- **WHEN** a player claims a line with two marked numbers that have not been drawn and the host rejects the claim
- **THEN** the player has one wrong claim and two corrected numbers

#### Scenario: Host claims are not counted
- **WHEN** the host claims an incorrect line for a player's paper card
- **THEN** the player's wrong claims do not change

#### Scenario: Aborted game discards its facts
- **WHEN** a game where a player made a wrong claim is aborted
- **THEN** that wrong claim is not counted in any statistic

### Requirement: Award catalogue

The system SHALL compute the following awards over the finished games of the session. Each award has one or more winners, or no winner when its condition is not met. Players who tie for an award SHALL share it. Amounts and counts SHALL go with the award so it can be explained.

| Award | Winner | Has a winner when |
|---|---|---|
| El Afilalápices | most lines won | at least 1 line |
| Rey/Reina del Cartón | most bingos won | at least 1 bingo |
| El Mecenas | most spent on cards | at least 2 players played |
| ONG del Bingo | lowest balance | that balance is below zero |
| El Pulpo | most cards in a single game | at least 2 cards |
| El Francotirador | highest ratio of amount won to amount spent | the player won more than they spent |
| Fiel pero Gafe | played every finished game and won nothing | at least 2 finished games |
| Speedy González | winners of the bingo of the fastest game | at least 2 finished games |
| Paciencia de Santo | winners of the bingo of the slowest game | the slowest game is not also the fastest |
| El Gafe Oficial | longest run of consecutive played games without a prize | a run of at least 3 games |
| Racha de Fuego | longest run of consecutive played games with a prize | a run of at least 2 games |
| Compartir es Vivir | most prizes shared with other players in a tie | at least 1 shared prize |
| El Ludópata | most cards over the session | at least 2 players played |
| El Rácano | played every one of their games with a single card | at least 2 games played and someone else played a game with more than one card |
| Cazador de Botes | biggest single prize | at least 1 prize |
| El Cartón Maldito | the player who played most often the card played in most games without ever winning | the card was played in at least 3 games |
| Pinocho | most wrong claims | at least 1 |
| El Miope del Año | most corrected numbers | at least 1 |
| La Siesta | most late claims | at least 1 |
| El Indeciso | most released cards | at least 2 |
| El del Cafelito | most games rested | at least 1 |
| Dedo Nervioso | most unmarked numbers | at least 3 |

The fastest and slowest games SHALL be those of the session statistics. A run counts only games the player played, so a game sat out does not break or extend it. For El Cartón Maldito, ties between cards SHALL go to the lowest card number, and the card SHALL be shown with its winners.

#### Scenario: Award with a single winner
- **WHEN** Ana won 3 lines, Leo 1 and Eva none
- **THEN** El Afilalápices goes to Ana with 3 lines

#### Scenario: Tied award is shared
- **WHEN** Ana and Leo each made 2 wrong claims and nobody made more
- **THEN** Pinocho goes to Ana and Leo with 2 wrong claims

#### Scenario: Award without a winner
- **WHEN** every player's balance is zero or above
- **THEN** ONG del Bingo has no winner

### Requirement: Gala drawn when the session closes

When the host closes the session with the gala, which needs at least one finished game, the system SHALL draw the gala:
- up to 8 awards chosen at random among the awards that have a winner, in a random order; when fewer than 8 have a winner, all of them;
- a podium of up to 3 players by amount won, leaving out players who won nothing, ordered as the session's player ranking by amount won.

The gala SHALL be fixed when it is drawn: every screen, including those that connect later, and the session restored after a server restart SHALL show the same awards in the same order. A session closed with the plain close SHALL have no gala, however many games finished.

#### Scenario: Eight of many
- **WHEN** the host closes with the gala a session where 14 awards have a winner
- **THEN** the gala has 8 of those 14 awards, chosen at random

#### Scenario: Fewer than eight
- **WHEN** the host closes with the gala a session where 5 awards have a winner
- **THEN** the gala has those 5 awards

#### Scenario: Awards without a winner never drawn
- **WHEN** nobody made a wrong claim
- **THEN** Pinocho is never part of the gala

#### Scenario: Same gala after restart
- **WHEN** the server restarts after the session was closed
- **THEN** the restored session has the same gala awards in the same order

#### Scenario: Plain close
- **WHEN** the host closes a session with three finished games using the plain close
- **THEN** the session has no gala

#### Scenario: Closing before any game finished
- **WHEN** the host closes a session before any game has finished
- **THEN** the session has no gala
