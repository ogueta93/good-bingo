# AGENTS.md

Rules for anyone writing code here, person or AI agent.

## Where to look

- [README.md](README.md): what the project is, commands and structure.
- [docs/architecture.md](docs/architecture.md): how the pieces fit together.
- [docs/development.md](docs/development.md): workflow, tests and generated files.
- [openspec/specs](openspec/specs): expected behaviour. Read the relevant spec before changing it.

## Language

English is the only language of the project: code, documentation, specs and commit messages. The texts of the interface are translated in `web/messages`.

## Tech stack

- Server: **Rust**.
- Site: **TypeScript** with **Svelte 5** and **Vite**.
- The protocol types used by the site are generated from Rust. Never edit them by hand.

## Architecture

These rules apply equally to the server and the site:

- Apply **SOLID** principles.
- Follow **hexagonal architecture** (ports and adapters): the domain is independent of infrastructure, and adapters depend on the domain, never the other way around.

## Site components

- Build the UI from **reusable components**. Before creating a new one, check whether an existing one can be reused or extended.

## Code comments

- Code must explain itself: clear names, small functions, expressive types.
- Comment only what the code cannot say, such as a non-obvious decision or constraint.

## Documentation

- Describe the project as it is today, briefly and without repeating what another document says. History belongs to git.
- Update `docs/` in the same change that makes it outdated.

## Workflow

- Every feature starts as an **OpenSpec** change.
- Archived changes are not kept: once their requirements are in `openspec/specs/`, delete them from `openspec/changes/archive/`.
- Branches:
  - `main`: stable.
  - `develop`: integration. Every feature branch starts from it.
  - A finished feature is merged into `develop`, and `develop` into `main`.

## Testing

- Tests are mandatory.
- Writing, updating or running tests is **always the last task of each change**, and only after a person has approved the implementation.
- Do not write or run tests after every small change during development.
