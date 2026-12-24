# Design

## Decisions

- **Site as files, not another container.** The web server that already owns the address serves them; Docker is only used to build them, so the machine needs no Node.js.
- **Files are added, not replaced.** Their names carry a hash, so a tab opened before an update still finds its own.
- **Stopping needs no saving.** Every command is stored when it is accepted; devices reconnect by themselves.

## Risks / Trade-offs

- With Apache, every connected device keeps one worker busy. Its default of 150 is shared with the other sites of the machine.
