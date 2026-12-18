# Spec Delta

## MODIFIED Requirements

### Requirement: Calling claims and wins aloud
When the voice is on, the display SHALL say:
- each new claim, with the player's name and the figure;
- the winners' names, when a figure is resolved;
- that a player's claim was not correct, when the host rejects it.

A new ball SHALL NOT interrupt a sentence being spoken: sentences SHALL be spoken in order.

#### Scenario: Claim
- **WHEN** the voice is on and Ana claims line
- **THEN** the display says that Ana claims line

#### Scenario: Win
- **WHEN** the voice is on and bingo is resolved with Ana as the winner
- **THEN** the display says that the bingo goes to Ana

#### Scenario: Wrong claim
- **WHEN** the voice is on and the host rejects Ana's line claim
- **THEN** the display says that Ana's line was not correct
