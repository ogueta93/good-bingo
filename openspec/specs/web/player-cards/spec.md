# web/player-cards Specification

## Purpose

Defines how a player chooses cards on the player screen: random picks, browsing and filtering the available cards, reserving and releasing them, and seeing what they owe.

## Requirements

### Requirement: Player's cards during card selection
While card selection is open, the player screen SHALL list the cards the player holds, digital and on paper, and SHALL show:
- how many cards the player holds;
- the card price;
- the amount the player owes the host for the upcoming game at that price, marked with a coin.

A resting player's cards SHALL be shown as not playing, and they SHALL owe nothing.

#### Scenario: Three cards at one euro
- **WHEN** a player holds three cards and the price is 1,00 €
- **THEN** the screen shows 3 cards and 3,00 € owed

#### Scenario: Price changes
- **WHEN** the host changes the price while the player is choosing cards
- **THEN** the amount owed updates to the new price without reloading

#### Scenario: Resting player
- **WHEN** a resting player opens the screen during card selection
- **THEN** their cards are shown as not playing and the amount owed is zero

### Requirement: Quick pick
While card selection is open, the player SHALL be able to ask for a number of random available cards in one action. They choose between 1 and the number of cards they can still take, given the limit of 24 cards per player and the cards available.

#### Scenario: Two random cards
- **WHEN** a player with no cards asks for 2 random cards
- **THEN** two available cards are added to the player's cards

#### Scenario: Not enough cards
- **WHEN** only 3 cards are available
- **THEN** the player cannot ask for more than 3 random cards

#### Scenario: At the limit
- **WHEN** a player already holds 24 cards
- **THEN** quick pick and reserving are not offered, and the screen says the limit is reached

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

### Requirement: Favourite numbers filter
The player SHALL be able to pick favourite numbers from 1 to 90. The available cards SHALL then show only cards containing at least one favourite, those with the most favourites first, each with its favourite count. The number of matching cards SHALL be shown.

#### Scenario: Favourite numbers
- **WHEN** a player sets 7 and 77 as favourites
- **THEN** only cards with 7 or 77 are listed, cards with both first, each showing its favourite count

#### Scenario: No match
- **WHEN** no available card has any favourite
- **THEN** the screen says no card matches and offers to clear the filters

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

### Requirement: Series filter and clearing
The player SHALL be able to show only the cards of one series. Clearing all filters SHALL restore the full list of available cards in card order.

#### Scenario: One series
- **WHEN** a player chooses series 3
- **THEN** only available cards of series 3 are listed

#### Scenario: Clearing
- **WHEN** the player clears the filters
- **THEN** every available card is listed in card order

### Requirement: Releasing a card
While card selection is open, the player SHALL be able to release a digital card they hold, after confirming it, which makes it available to everyone again. Cards held on paper SHALL NOT offer release on the player screen; only the host releases them.

#### Scenario: Releasing a digital card
- **WHEN** a player releases one of their digital cards and confirms
- **THEN** the card leaves their cards and appears among the available cards

#### Scenario: Paper card
- **WHEN** a player looks at a card the host registered from paper
- **THEN** the card is labelled as on paper and has no release button

### Requirement: Player command feedback
A player command that the server rejects SHALL leave the screen as it was and show the translated error next to the control that sent it. While a command waits for its reply, its control SHALL show that it is busy and SHALL NOT send it again.

#### Scenario: Double tap on reserve
- **WHEN** the player taps reserve twice before the reply arrives
- **THEN** only one reservation is sent

### Requirement: Available cards toolbar and filters dialog
While browsing the available cards, a toolbar SHALL stay at the top of the screen with a compact button back to the player's cards, which shows how many cards they hold, how many cards are free, and a filters button that shows whether any filter is active. The favourite numbers, the ordering and the series filter SHALL open in a dialog centred on the screen, which offers to clear the filters and closes with a button that says how many cards match.

#### Scenario: Toolbar always at hand
- **WHEN** a player browses the available cards
- **THEN** the back button and the filters button are visible at the top without scrolling

#### Scenario: Filters in a dialog
- **WHEN** a player taps the filters button, orders by "Ending in…" and closes the dialog
- **THEN** the filters button shows that filters are active and the cards are browsed in the new order from the first one
