## ADDED Requirements

### Requirement: Gala sound

While the display plays the awards gala and its sound is on, it SHALL play:
- a cabaret music track of its own, not one of the six game tracks, from the intro until the podium has been revealed, and the track SHALL go on looping while the podium stays;
- a drum roll during the suspense before each award's winners are revealed and before the first place of the podium;
- a short fanfare when the winners of an award are revealed;
- cheering and applause when the first place of the podium is revealed.

The game background music SHALL not play during the gala. The gala sounds SHALL follow the speaker button and the volume mix like every other display sound, and SHALL follow the licence and credits rule of the display sounds.

#### Scenario: Drum roll and fanfare
- **WHEN** an award screen of the gala reveals its winners with sound on
- **THEN** a drum roll plays during the suspense and a fanfare plays on the reveal

#### Scenario: Sound off
- **WHEN** the display's sound is off during the gala
- **THEN** the gala plays silently
