## ADDED Requirements

### Requirement: Session statistics for the player
The player results SHALL show, besides the session balance, the player's lines and bingos won, biggest prize, best card and position in the ranking by amount won; the session's games played, total paid in prizes and most drawn number; and the top 3 players by amount won, the player with the most lines and the player with the most bingos. A figure, prize or card the player has not won SHALL be left out rather than shown as zero. The statistics SHALL follow any correction made by the host.

#### Scenario: Own highlights
- **WHEN** the player won a line of 2,00 € with card 12 and a bingo of 8,00 € with card 12, and is second in winnings
- **THEN** the results show 1 line, 1 bingo, a biggest prize of 8,00 €, card 12 as the best card and position 2

#### Scenario: Nothing won yet
- **WHEN** the player has not won anything in the session
- **THEN** the results show no biggest prize and no best card, and still show the session and the other players

#### Scenario: Other players
- **WHEN** Carmen leads in winnings and has the most bingos, and Luis has the most lines
- **THEN** the results show Carmen first in the top 3, Carmen as bingo leader and Luis as line leader
