## 1. Domain

- [x] 1.1 Allow marking undrawn numbers and remove the `NumberNotDrawn` error
- [x] 1.2 Give claims a verdict from the drawn balls, keep every new claim pending, and refuse bingo while the line is open (`LineStillOpen`)
- [x] 1.3 Add claim rejection by the host and the `ClaimRejected` session event
- [x] 1.4 Resolve only correct claims (`ClaimNotCorrect`) and suggest the earliest correct claims

## 2. Protocol and application

- [x] 2.1 Add `ClaimView.correct`, `Command::RejectClaim`, `Event::ClaimRejected`, the new error codes, and bump the protocol version to 5
- [x] 2.2 Handle the host reject command and broadcast the rejection with updated suggestions
- [x] 2.3 Regenerate the TypeScript types and the web transcript fixtures

## 3. Web

- [x] 3.1 Player: free marking, floating claim bar driven by marks, bingo only after the line, rejected outcome
- [x] 3.2 Host: verdict badge in the claim banner and arbitration, only correct claims selectable, discard action, host claims follow the line-then-bingo rule
- [x] 3.3 Display: "claim not correct" announcement; voice phrase for rejected claims
- [x] 3.4 Messages in English and Spanish

## 4. Review

- [x] 4.1 Screenshots and GIFs of the new claim flow for human approval

## 5. Tests (after approval)

- [x] 5.1 Domain and application tests for free marking, verdicts, line-before-bingo, rejection and resolution rules
- [x] 5.2 Web tests for the claim bar, the host verdict and discard, and the display and voice announcements
- [x] 5.3 Run `cargo test`, `cargo clippy --all-targets`, `npm test` and `npm run check`

## 6. Workflow

- [ ] 6.1 Commit, merge into `develop` and `main`, and archive the change
