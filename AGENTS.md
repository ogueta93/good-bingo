# AGENTS.md

## Language

English is the only language of the project: code, documentation, specs, commit messages and this file.

## Tech stack

- Backend: **Rust**.
- Frontend: **TypeScript** with **Svelte 5** and **Vite**. **PixiJS** only for canvas-rendered scenes (e.g. drum and ball draw), wrapped in components.
- Protocol types shared between backend and frontend are generated from Rust. Generated types are never edited by hand.

## Architecture

These rules apply equally to backend and frontend:

- Apply **SOLID** principles.
- Follow **hexagonal architecture** (ports and adapters): the domain is independent of infrastructure, and adapters depend on the domain, never the other way around.

## Frontend components

- The UI is always built from **reusable components**. Before creating a new one, check whether an existing component can be reused or extended.

## Code comments

These rules apply equally to backend and frontend:

- Code must be self-explanatory: clear names, small functions, expressive types.
- Comment only when strictly necessary (non-obvious decisions, constraints that cannot be expressed in code). Never comment what the code already says.

## Workflow

- All work is done through **OpenSpec**. Every feature starts as an OpenSpec change.
- Branching:
  - `main`: stable branch.
  - `develop`: integration branch. Every feature/OpenSpec branch is created from `develop`.
  - When a feature is finished, it is merged into `develop`, and finally `develop` is merged into `main`.

## Testing

- Tests are mandatory.
- Writing, updating or running tests is **always the last task of each spec**, and only after a human has approved the spec's implementation.
- Do not write or run tests after every small change during development.
