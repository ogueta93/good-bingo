## MODIFIED Requirements

### Requirement: Gala on the display after closing

When the session is closed and it has a gala, the display SHALL play the gala over the whole screen instead of the closed session screen. A display that connects to a closed session with a gala, or reloads, SHALL play the gala from the beginning. A closed session without a gala SHALL keep the closed session screen. The host and player screens SHALL NOT play the gala.

#### Scenario: Host closes the session
- **WHEN** the host closes the session with the gala while the display is open
- **THEN** the display starts the gala

#### Scenario: Display opened later
- **WHEN** the display opens a session that was closed with a gala
- **THEN** the gala plays from its intro

#### Scenario: No gala
- **WHEN** the display opens a session that was closed with the plain close
- **THEN** it shows the closed session screen
