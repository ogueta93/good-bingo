## ADDED Requirements

### Requirement: Winning cards are public
The public view of the current game SHALL include the winning cards: every card of a winning claim and every card a correction made a winner. Each SHALL have its number, its series if any, and its layout, and SHALL be listed once even if it won line and bingo. Other players' cards SHALL stay private until they win. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Line winner in the view
- **WHEN** a display connects after the line was won by card 12
- **THEN** its view includes card 12 with its layout among the winning cards

#### Scenario: Card held on paper wins
- **WHEN** the host claims bingo for a paper card and resolves it as the winner
- **THEN** that card and its layout are among the winning cards

#### Scenario: Losing cards stay private
- **WHEN** a display receives the view during the drawing
- **THEN** it has the layouts of the winning cards only, never of other players' cards

#### Scenario: Outdated site
- **WHEN** a site built for the previous protocol version connects
- **THEN** it is rejected as unsupported and asked to reload

### Requirement: Winning cards follow resolutions
When a figure is resolved and when the host corrects the winners, every device SHALL receive the updated winning cards with that event. Opening the next game SHALL empty them.

#### Scenario: Line resolved
- **WHEN** the host resolves the line with card 12 as the winner
- **THEN** the figure-resolved event that every device receives includes card 12 with its layout among the winning cards

#### Scenario: Correction
- **WHEN** the host corrects the bingo winners from card 12 to card 30 after the game finished
- **THEN** every device receives winning cards that include card 30 and the line winners, and no longer include card 12 unless it won the line

#### Scenario: Next game
- **WHEN** the host opens the next game
- **THEN** the winning cards of the public view are empty
