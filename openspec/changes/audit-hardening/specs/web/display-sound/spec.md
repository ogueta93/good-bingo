## ADDED Requirements

### Requirement: One music track at a time
At most one music track SHALL sound at any moment. Starting a track, or switching sound off, while another fades out SHALL silence the one fading at once. A voice call interrupted by the system SHALL NOT block the following calls or the music.

#### Scenario: Gala after background music
- **WHEN** the host closes the session with the gala while background music plays on the display
- **THEN** only the gala track is heard, and switching sound off leaves the display silent
