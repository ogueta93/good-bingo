## 1. Server

- [x] 1.1 Refuse insecure origins unless allowed; listen on the same machine by default
- [x] 1.2 Encrypt stored records with `STORAGE_KEY` and restrict the database file permissions
- [x] 1.3 Limit commands per device and unidentified connections per address and in total
- [x] 1.4 Replace an abandoned session when the server is full

## 2. Web and deployment

- [x] 2.1 Refuse to build the site for an insecure server unless allowed
- [x] 2.2 Compose with Caddy, unpublished server port, required secrets and hardened containers; README

## 3. Review and publish

- [x] 3.1 Run the compose deployment with HTTPS, attack the server again, republish and ask the user for approval

## 4. Tests (after approval)

- [x] 4.1 Server tests: origins, encryption, command budget, pending connections, making room
- [x] 4.2 Web test: server address check at build
- [x] 4.3 Run every test and check, and `openspec validate security-closure`
