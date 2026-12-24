## 1. Domain and application

- [x] 1.1 Cap the pool at 100 series; reject a second waiting claim for the same card and figure
- [x] 1.2 Compute player statistics once per view
- [x] 1.3 Hide the verdict of waiting claims and the win probabilities from the roles that must not or need not receive them
- [x] 1.4 Delete never-used sessions after 2 hours; bump `JOURNAL_VERSION` to 10 and `PROTOCOL_VERSION` to 12; regenerate types

## 2. Server

- [x] 2.1 Sliding-window limiter for wrong codes and session creation; client address from the trusted proxy
- [x] 2.2 Heartbeat, dead connection detection, send timeout, connections per device, no send delay
- [x] 2.3 Restore sessions one by one skipping unreadable ones; stop a session whose storage cannot be recovered
- [x] 2.4 Update the database library to a SQLite without the known advisory, if possible

## 3. Web

- [x] 3.1 Reconnect on missing heartbeats or replies
- [x] 3.2 Fix the orphaned music track and the paused voice clip
- [x] 3.3 Fix the recent-balls rack layout cost and the interrupted swipe
- [x] 3.4 Settings with current values; message for an unreadable photo
- [x] 3.5 Remove unused code and messages; one helper for reduced motion

## 4. Review and publish

- [x] 4.1 Repeat the audit's attacks and measurements against the new version, republish to Cloudflare and ask the user for approval

## 5. Tests (after approval)

- [x] 5.1 Domain and application tests for section 1; regenerate the web transcript fixture
- [x] 5.2 Server tests for section 2
- [x] 5.3 Web tests for section 3
- [x] 5.4 Run every test and check, and `openspec validate audit-hardening`
