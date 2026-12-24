## ADDED Requirements

### Requirement: Secure server address
The site SHALL NOT build for an unencrypted `http://` server that is not the same machine, unless insecure use is explicitly allowed for a private network, so a published site always reaches its server encrypted.

#### Scenario: Insecure server address
- **WHEN** the site is built with the server address `http://bingo.example.com`
- **THEN** the build fails with a message explaining that HTTPS is needed

#### Scenario: Local build
- **WHEN** the site is built with no server address configured
- **THEN** it builds for the server on the same machine
