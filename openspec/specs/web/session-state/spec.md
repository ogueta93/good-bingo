# web/session-state Specification

## Purpose

Defines how the web application keeps its own copy of the session, as seen by the device's role, matching the server's view by starting from snapshots and applying every update the server sends.

## Requirements

### Requirement: State from snapshots
The session state on a device SHALL be replaced entirely by every session view the server sends, whether it comes at connection, after a reconnection or as a resync after a game-wide change.

#### Scenario: Next game opened
- **WHEN** the host opens the next game and the server sends a new view to every device
- **THEN** each device's state is exactly that view

#### Scenario: Reconnection
- **WHEN** a device reconnects after missing several balls
- **THEN** its state shows every ball drawn while it was away

### Requirement: State from events
Between snapshots, the device SHALL apply each event in the order received, and the result SHALL equal the view the server would send for that role at that moment. Every event in the protocol SHALL be handled.

#### Scenario: Ball drawn
- **WHEN** a display receives a ball drawn event for ball 47
- **THEN** its state shows 47 as the last ball, adds it to the drawn balls and updates the draw position

#### Scenario: Own card added
- **WHEN** a player receives an event that a card was added to them
- **THEN** the card appears among the player's own cards and leaves the available cards

#### Scenario: Same result as a fresh view
- **WHEN** a sequence of events from a real game is applied to the starting view of a role
- **THEN** the resulting state equals the view the server gives that role after the same sequence

### Requirement: Probabilities
The device SHALL keep the latest win probabilities received for the current game. It SHALL ignore probabilities computed for an earlier game or for fewer drawn balls than it already has, and it SHALL clear them when the game finishes or the next game opens.

#### Scenario: Stale estimate
- **WHEN** probabilities computed after ball 30 arrive once the device already has probabilities after ball 31
- **THEN** the stale probabilities are ignored

#### Scenario: Game finished
- **WHEN** the game finishes
- **THEN** the device shows no probabilities

### Requirement: Role-filtered state
The state SHALL only contain what the server sends to the device's role. It SHALL NOT infer private data of other roles.

#### Scenario: Player state
- **WHEN** a player's device builds its state
- **THEN** it contains the public view and the player's own cards, and no host data
