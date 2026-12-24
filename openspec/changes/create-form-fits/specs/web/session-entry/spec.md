## MODIFIED Requirements

### Requirement: Entry screen fits the screen
The entry screen SHALL show the title, the stored sessions to continue, the mode chooser and the form of the chosen mode without scrolling on phones from 360 by 640, tablets, computers and TVs, in portrait and landscape. To make room it SHALL shrink or hide the drum, keep the language selector in a corner of the title row, show the modes in one row (two by two in landscape), and offer the stored sessions as a single control: one button for one session, or a list to pick from and a continue button for several.

#### Scenario: Small phone
- **WHEN** a 360 by 640 phone with several stored sessions opens the entry screen and chooses to create a session
- **THEN** the title, the stored sessions, the modes and the whole creation form are visible without scrolling

#### Scenario: Phone in landscape
- **WHEN** a 640 by 360 phone in landscape opens the entry screen in any mode
- **THEN** the title, the stored sessions and the modes sit beside the form, and nothing needs scrolling

#### Scenario: Several stored sessions
- **WHEN** a device has stored access to three sessions
- **THEN** the entry screen shows one list with the three sessions and a continue button that resumes the selected one
