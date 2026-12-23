# web/awards-gala Specification

## Purpose

The awards gala that the display (TV) plays when the host closes the session: a full-screen Las Vegas cabaret show of humorous awards and the final podium.

## Requirements

### Requirement: Gala on the display after closing

When the session is closed and it has a gala, the display SHALL play the gala over the whole screen instead of the closed session screen. A display that connects to a closed session with a gala, or reloads, SHALL play the gala from the beginning. A closed session without a gala SHALL keep the closed session screen. The host and player screens SHALL NOT play the gala.

#### Scenario: Host closes the session
- **WHEN** the host closes a session with finished games while the display is open
- **THEN** the display starts the gala

#### Scenario: Display opened later
- **WHEN** the display opens a session that was closed with a gala
- **THEN** the gala plays from its intro

#### Scenario: No gala
- **WHEN** the display opens a session that was closed before any game finished
- **THEN** it shows the closed session screen

### Requirement: Gala sequence

The gala SHALL play in this order, each screen filling the display:
1. an intro where a red curtain opens behind the stage drapes and fades away unnoticed, revealing the title of the gala, sweeping spotlights and a marquee of chasing bulbs;
2. one screen per award of the gala, in the gala's order;
3. the podium.

Each screen before the podium SHALL advance by itself after about 8 seconds. The gala SHALL offer no controls.

#### Scenario: Automatic advance
- **WHEN** an award screen has been shown for about 8 seconds
- **THEN** the next award screen, or the podium after the last award, takes its place

### Requirement: Award screen

Each award screen SHALL show, readable from across the room:
- the award's title;
- a short humorous explanation of what it rewards;
- after a short suspense, the winners' names revealed under a spotlight with confetti, together with the figure that earned it (for example "3 lines", "12 € spent", "2 wrong claims"), and for El Cartón Maldito the card number.

Up to 3 winners SHALL be named; when more players share an award, the screen SHALL say how many more. Names that do not fit SHALL be shortened with an ellipsis, never broken letter by letter. Titles and explanations SHALL be shown in the display's language.

#### Scenario: Reveal
- **WHEN** the screen for El Afilalápices won by Ana with 3 lines appears
- **THEN** it shows the title and the explanation first, and then reveals "Ana" and "3 lines" with confetti

#### Scenario: Many winners
- **WHEN** 5 players share El del Cafelito
- **THEN** the screen names 3 of them and says 2 more share it

### Requirement: Transitions between screens

The gala SHALL change screens with cabaret-style transitions, such as red curtains closing and opening or falling and rising, a spotlight iris and a marquee wipe, and SHALL not use the same transition twice in a row. When a person prefers reduced motion, screens SHALL change with a plain fade, and the spotlights, bulbs and confetti SHALL stay still.

#### Scenario: Varied transitions
- **WHEN** the gala moves through three award screens
- **THEN** no two consecutive changes use the same transition

#### Scenario: Reduced motion
- **WHEN** the person prefers reduced motion
- **THEN** screens change with a fade and nothing sweeps or falls

### Requirement: Final podium

The podium SHALL reveal the third place, then the second and finally the first, each with the name and the amount won, the first with a shower of coins and confetti. With fewer than 3 players on the podium, only the existing places SHALL be revealed; with nobody on it, the gala SHALL end on a closing message. The podium SHALL then stay on screen.

#### Scenario: Podium order
- **WHEN** the gala reaches the podium of Ana, Leo and Eva
- **THEN** Eva appears third, then Leo second, then Ana first, and the podium stays
