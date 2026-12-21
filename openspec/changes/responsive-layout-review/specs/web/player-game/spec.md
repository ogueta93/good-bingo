## MODIFIED Requirements

### Requirement: Game tab layout
The player's cards SHALL always be shown at a readable size, never shrunk to fit the height of the screen, because they are the most important part of the game tab; when the game box at its large size and a card do not fit together, the page scrolls, and the player can make the game box smaller or hide it. In portrait the cards SHALL take the full width available. On landscape screens the draw and the cards SHALL sit side by side, with the game box as a narrower column and the cards taking the larger part of the width; on short landscape screens such as phones held sideways the game box SHALL be a slim column so that the cards get most of the screen. The drum and the last ball SHALL grow to fill the game box. The paused notice SHALL float just above the bottom bar on every tab, saying that the Game Master is reviewing claims only while a claim waits, and otherwise only that the game is paused, visible even when the game box is hidden; the not taking part notice SHALL float on the bottom edge of the game box; neither pushes the cards down, and the claim buttons above the tab bar SHALL share one row.

#### Scenario: Card keeps its size
- **WHEN** a player follows the draw on a 390 by 844 phone with the game box at its large size
- **THEN** the card in the carousel takes the full width and the page may scroll a little

#### Scenario: Paused game
- **WHEN** the Game Master pauses the game to review a claim
- **THEN** the paused notice floats just above the bottom bar on every tab, even with the game box hidden, and the cards stay where they were

#### Scenario: Cards first on a phone held sideways
- **WHEN** a player follows the draw on an 844×390 phone in landscape
- **THEN** the game box is a slim column on one side and the cards take most of the screen

## ADDED Requirements

### Requirement: Cards in columns
In the list and compact views, the player's cards SHALL be laid out in as many columns as fit at a readable card width, so that on landscape screens, tablets and desktops several cards are seen at a glance; on a portrait phone they SHALL stay in a single column. Columns SHALL keep the card order, including the order by progress, and the claim state floating on each card. The carousel SHALL keep showing one card at a time, sized to the space available.

#### Scenario: Compact cards on a phone held sideways
- **WHEN** a player with six cards chooses the compact view on an 844×390 phone in landscape
- **THEN** the cards sit in two columns beside the slim game box and four of them are visible at once

#### Scenario: List on a desktop
- **WHEN** a player with six cards chooses the list view on a 1440×900 screen
- **THEN** the cards sit in several columns instead of one narrow column

#### Scenario: Portrait phone
- **WHEN** a player with six cards chooses the compact view on a 390×844 phone in portrait
- **THEN** the cards stay in one column at the full width
