# Proposal

## Why

The deployment assumes a machine of its own for the server and GitHub Pages for the site. Many people already have a machine with a web server on ports 80 and 443, where one address for everything is simpler and needs no public repository.

## What Changes

- The site can be built with Docker alone and served by any web server from the same address as the game server. An example for Apache is included.
- The server stops at once when it is told to, so updates do not wait.
- The compose file serves the site too, so a machine of its own needs only a domain and a key.
- The automated publication to GitHub Pages and its not-found page are removed. The workflow now checks the server and the site on every push.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server/operations`: site and server on one address, stopping.
- `web/publishing`: automatic checks instead of publication.

## Impact

- `deployment/`: build of the site and Apache example. `bingo-server`: stop signal. Workflow. Deployment guide.
