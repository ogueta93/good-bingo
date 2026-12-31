## ADDED Requirements

### Requirement: Claim review responds at once
On a current phone, the claim review SHALL be on screen within half a second of tapping "Review", with up to six cards in it. Tapping to reject a claim, claim for a player or resolve a figure SHALL show the control as busy within a fifth of a second, and the review SHALL show the result within half a second of the server's reply. The cards SHALL keep their style, marks and size.

#### Scenario: Opening the review
- **WHEN** the host taps "Review" on a phone with one line claimed and another card complete but not claimed
- **THEN** both cards are on screen within half a second

#### Scenario: Rejecting a claim
- **WHEN** the host rejects one of several waiting claims
- **THEN** the button shows it is busy at once, and the claim leaves the review within half a second of the server's reply

#### Scenario: Resolving a figure
- **WHEN** the host resolves the bingo
- **THEN** the button shows it is busy at once, and the review closes within half a second of the server's reply
