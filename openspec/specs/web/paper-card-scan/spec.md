# web/paper-card-scan Specification

## Purpose

Defines how the host controller scans a paper card with the device camera and reads its numbers on the device, producing a proposal the host reviews and corrects before registering the card.

## Requirements

### Requirement: Opening the scanner
The paper card dialog SHALL offer a "Scan card" button that opens the card scanner over the dialog, filling the whole screen. The camera view and the picture SHALL take all the space left by the title, the hint and the actions, in portrait and in landscape; on short landscape screens the actions SHALL sit beside the picture. Closing the scanner SHALL return to the paper card form unchanged. Leaving the scanner in any way SHALL stop the camera.

#### Scenario: Phone turned sideways
- **WHEN** the host turns the phone to landscape while the scanner shows the camera
- **THEN** the camera view, its frame and its grid grow to the landscape screen and the actions move beside them

#### Scenario: Scanner opened and closed
- **WHEN** the host taps "Scan card" in Carmen's paper card dialog and then closes the scanner
- **THEN** the camera stops and Carmen's paper card form shows the numbers it had before

### Requirement: Live camera with a guide
When the device can show the live camera, the scanner SHALL show the rear camera filling the available space with a guide of 3 rows and 9 columns over it and a hint asking to fit one card inside the guide and saying it need not be exact. When the camera shows a portrait picture, the hint SHALL also suggest turning the phone sideways to see the card bigger. A capture button SHALL take the picture.

#### Scenario: Framing the card
- **WHEN** the scanner opens on a phone with a camera over a secure connection and the host allows the camera
- **THEN** the scanner shows the live rear camera with the 3 × 9 guide and a capture button

### Requirement: Photo fallback
The scanner SHALL always offer a button to choose a photo from the device's photo library. The live camera SHALL be released while the picker is open. When the live camera cannot be used, because the permission was denied, the connection is not secure, or there is no camera, the scanner SHALL say so in a short translated line and offer only the photo button.

#### Scenario: Camera permission denied
- **WHEN** the host denies the camera permission
- **THEN** the scanner says the camera is not available and offers to choose a photo

#### Scenario: Site opened over the local network without a secure connection
- **WHEN** the host controller is opened at a plain `http://` local network address
- **THEN** the scanner offers only to choose a photo

### Requirement: Locating the card
After a picture is taken or chosen, the scanner SHALL propose the corners of the card's number grid found in the picture, searching near the guide for a captured picture and in the whole picture for a chosen photo. When no grid is found, the proposed corners SHALL be those of the guide.

#### Scenario: Card found in the picture
- **WHEN** the host captures a card roughly inside the guide
- **THEN** the handles start on the corners of the card's number grid, without dragging

#### Scenario: Photo with several cards
- **WHEN** the host chooses a photo showing several cards
- **THEN** the handles start on one of the cards and the host can drag them onto another

### Requirement: Adjusting the corners
The scanner SHALL show the picture with four corner handles on the proposed corners, joined by the 3 × 9 grid they define. The host SHALL be able to drag each handle onto a corner of the card's number grid, with a magnified view of the area under the finger while dragging. The host SHALL be able to read the numbers or go back to take another picture.

#### Scenario: Slanted photo
- **WHEN** the host chooses a photo where the card is slanted and drags the four handles onto the corners of its numbers
- **THEN** the drawn grid follows the card's rows and columns and the host can read the numbers

### Requirement: Reading on the device
Reading the numbers SHALL run entirely on the device with a recognition engine served by the site. No picture SHALL be sent to the game server or any other service, and no picture SHALL be stored once the scanner closes. The engine SHALL be loaded only the first time the scanner reads a card in a visit.

#### Scenario: First reading of the visit
- **WHEN** the host reads a card for the first time since opening the site
- **THEN** the engine is loaded from the site and no request carries the picture

### Requirement: Reading progress and failure
While reading, the scanner SHALL show whether it is preparing the reader or reading, with a progress indicator that cannot be mistaken for a finished reading. If the engine cannot be loaded or the reading fails, the scanner SHALL say so and let the host try again or type the numbers.

#### Scenario: Preparing then reading
- **WHEN** the host reads a card for the first time in a visit
- **THEN** the scanner shows that it is preparing the reader and then that it is reading

#### Scenario: Engine unavailable
- **WHEN** the recognition engine cannot be loaded
- **THEN** the scanner says the card could not be read and offers to try again or go back to typing

### Requirement: Reading a cell
The reading SHALL treat the grid as 27 cells. Each cell SHALL be read as blank or as a number from 1 to 90 with a level of certainty. A number SHALL be read whole even when it is printed close to the cell's ruling or the corners are slightly off, and SHALL belong to the cell where most of it lies. A number SHALL be taken as doubtful when the reader is unsure of it or when it does not belong to the column of its cell. Rows SHALL keep their numbers in column order.

#### Scenario: Number in the wrong column
- **WHEN** the reader reads 71 in a cell of the second column
- **THEN** that number is doubtful

#### Scenario: Numbers printed against the ruling
- **WHEN** the card prints numbers close to the cell lines and the corners sit a little outside the grid
- **THEN** each number is read whole and placed in its row

#### Scenario: Smudged digit
- **WHEN** the reader is unsure of the number in a cell
- **THEN** that number is doubtful

### Requirement: Proposal for review
After reading, the scanner SHALL close and fill the paper card form with the numbers read, five per row in column order. A row with more than five numbers SHALL keep the five most certain ones. A missing number SHALL leave its field empty. Doubtful numbers and empty fields SHALL be highlighted until the host edits them, and a translated line SHALL say how many numbers need checking. The form SHALL NOT be sent by the scan; the host registers it with the Register button after the usual checks.

#### Scenario: Clean reading
- **WHEN** the reader reads all 15 numbers of Carmen's card with certainty
- **THEN** the form shows the 15 numbers with nothing highlighted, and the card is registered only when the host taps Register

#### Scenario: Two numbers to check
- **WHEN** the reader is unsure of one number and misses another
- **THEN** the form highlights the doubtful number and the empty field and says 2 numbers need checking

#### Scenario: Host fixes a doubtful number
- **WHEN** the host types over a highlighted number
- **THEN** that field is no longer highlighted

### Requirement: Unreadable photo
When the chosen photo cannot be opened, the scanner SHALL say so and let the host choose another photo or type the numbers.

#### Scenario: Unsupported format
- **WHEN** the host chooses a photo in a format their browser cannot open
- **THEN** the scanner says the photo cannot be opened and offers choosing another
