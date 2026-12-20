## MODIFIED Requirements

### Requirement: Number pattern ordering
The player SHALL be able to order the available cards by how many of their numbers are even, by how many are odd, or by how many end in digits they pick from 0 to 9, offered as "Ending in…". Most matching numbers come first, and each card shows its count. Until the player picks an order, no order option is selected. Ordering by card number SHALL NOT be offered as an option; clearing the filters returns to the initial order. Ordering SHALL combine with the favourite numbers filter.

#### Scenario: Mostly even
- **WHEN** a player chooses the even order
- **THEN** every available card is listed, ordered by how many even numbers it has, most first

#### Scenario: Lucky sevens
- **WHEN** a player picks the digit 7
- **THEN** cards are ordered by how many of their numbers end in 7

#### Scenario: No card number option
- **WHEN** a player opens the available cards
- **THEN** the order options are more even, more odd and "Ending in…", and none of them is selected

### Requirement: Browsing available cards
While card selection is open, the player SHALL browse the available cards one at a time in a carousel centred in the height left between the toolbar and the tab bar: one card fills the width with the next one peeking, the player swipes or uses previous and next buttons, and a counter says which card of how many is shown. Each card SHALL show a small take button floating on the top corner of its frame, never over its numbers. A card the player takes SHALL stay visible in the same position of the carousel, its take button replaced by a remove button that releases it at once, so the player can change their mind. A card taken by someone else while the player is browsing SHALL disappear from the carousel. A card released by someone else SHALL appear in it.

#### Scenario: Reserving a chosen card
- **WHEN** a player taps take on an available card
- **THEN** the card joins the player's cards and stays on screen at the same position, showing a remove button instead of take

#### Scenario: Changing their mind
- **WHEN** a player taps remove on a card they took while browsing
- **THEN** the card is released and offers take again

#### Scenario: No endless list
- **WHEN** a player browses 300 available cards
- **THEN** one card is shown at a time with its position, such as "3 of 300", and the page does not grow with the number of cards

#### Scenario: Card taken meanwhile
- **WHEN** another player reserves a card the player is looking at
- **THEN** the card leaves the carousel, and a late tap on it shows the translated "card unavailable" message

## ADDED Requirements

### Requirement: Available cards toolbar and filters dialog
While browsing the available cards, a toolbar SHALL stay at the top of the screen with a compact button back to the player's cards, which shows how many cards they hold, how many cards are free, and a filters button that shows whether any filter is active. The favourite numbers, the ordering and the series filter SHALL open in a dialog centred on the screen, which offers to clear the filters and closes with a button that says how many cards match.

#### Scenario: Toolbar always at hand
- **WHEN** a player browses the available cards
- **THEN** the back button and the filters button are visible at the top without scrolling

#### Scenario: Filters in a dialog
- **WHEN** a player taps the filters button, orders by "Ending in…" and closes the dialog
- **THEN** the filters button shows that filters are active and the cards are browsed in the new order from the first one
