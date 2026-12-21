## ADDED Requirements

### Requirement: Card scanner scenarios
The sandbox SHALL include scenarios that open the host's card scanner on a made-up player with a sample picture of a paper card drawn by the project, so the corner adjustment, the reading progress, the failed reading and the proposal with numbers to check can be seen without a camera.

#### Scenario: Proposal to check
- **WHEN** the host opens the scanner scenario with numbers to check
- **THEN** the paper card form shows the sample card's numbers with the doubtful ones highlighted

#### Scenario: Corner adjustment without a camera
- **WHEN** the host opens the scanner scenario for the corner adjustment on a computer without a camera
- **THEN** the sample picture is shown with the four corner handles
