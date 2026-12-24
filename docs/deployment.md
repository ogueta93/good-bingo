# Deployment

There are two parts: the **server**, which needs a machine that is always on, and the **site**, static files that any web host can serve. This guide uses Docker Compose for the first and GitHub Pages for the second.

## Server

You need a machine with Docker, a domain that points to it, and ports 80 and 443 open.

```sh
cp deployment/.env.example deployment/.env
```

Set these three values in `deployment/.env`:

| Variable | Value |
| --- | --- |
| `DOMAIN` | Domain of the server, for example `bingo.example.com` |
| `ALLOWED_ORIGINS` | Address of the site without a path, for example `https://user.github.io` |
| `STORAGE_KEY` | A secret made with `openssl rand -hex 32` |

```sh
docker compose -f deployment/compose.yaml up -d --build
```

Caddy obtains the HTTPS certificate and forwards requests to the server. Check it at `https://bingo.example.com/health`, which answers with status 200.

To update, pull the new code and run the same command. Sessions survive, unless the new version changes how they are stored.

### Using your own proxy

Start only the server and forward HTTPS requests and WebSocket upgrades to `127.0.0.1:8080`:

```sh
docker compose -f deployment/compose.yaml up -d --build bingo-server
```

The proxy must add the client's address at the end of `X-Forwarded-For`. If there is another one in front of it, such as a CDN, configure yours to pass on the real client address; otherwise everyone shares the same limits.

## Site on GitHub Pages

The workflow in `.github/workflows/pages.yml` checks, builds and publishes the site on every push to `main`. In the repository settings:

1. Set Pages to deploy from **GitHub Actions**.
2. Add the repository variable `BINGO_SERVER_URL` with the server address, for example `https://bingo.example.com`.

### On another web host

```sh
cd web
npm ci
VITE_SERVER_URL=https://bingo.example.com npm run build
```

Serve `web/dist` and answer unknown addresses with `index.html`.

## Configuration

### Server

An invalid value stops the server at startup with a message that names the variable.

| Variable | Default | Description |
| --- | --- | --- |
| `BIND_ADDRESS` | `127.0.0.1:8080` | Address and port to listen on. The container uses `0.0.0.0:8080` |
| `DATABASE_PATH` | `./data/bingo.sqlite` | SQLite file, created if missing |
| `STORAGE_KEY` | none | Encrypts the stored sessions. At least 32 characters |
| `ALLOWED_ORIGINS` | `http://localhost:7069` | Sites that can use the server, separated by commas |
| `ALLOW_INSECURE_HTTP` | `false` | Accepts `http://` sites from other machines. Only for a private network |
| `TRUST_PROXY_HEADERS` | `false` | Takes the client address from the proxy. Compose sets it to `true` |
| `INACTIVE_SESSION_HOURS` | `6` | Hours without use before a session is deleted |
| `CLOSED_SESSION_RETENTION_HOURS` | `24` | Hours a closed session is kept |
| `MAX_ACTIVE_SESSIONS` | `100` | Sessions at the same time |
| `MAX_DEVICES_PER_SESSION` | `200` | Devices that can join a session |
| `MAX_SESSIONS_PER_ADDRESS_HOUR` | `20` | Sessions that one client address can create per hour |
| `RUST_LOG` | `info` | Log level |

### Site

Read when building, from the environment or `web/.env.local`.

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_SERVER_URL` | `http://localhost:8080` | Address of the server |
| `VITE_BASE_PATH` | `/` | Path where the site is served, for example `/good-bingo/`. The workflow sets it |
| `VITE_ALLOW_INSECURE_HTTP` | `false` | Allows an `http://` server on another machine. Only for a private network |

## Security

- **In transit:** connections from other machines must use HTTPS and secure WebSockets. The server and the site build refuse anything else unless told otherwise.
- **At rest:** sessions are encrypted with `STORAGE_KEY`. Keep a copy of the key: stored sessions cannot be read without it.
- **Access:** only the allowed sites can use the server from a browser. Each device has its own token, and the server stores only its hash.
- **Abuse:** wrong codes, new sessions, connections and commands are limited. A large distributed attack has to be stopped in front of the server.
- **Exposure:** the server's port is published only on its own machine, and the containers run without extra privileges.

## Backups

Sessions last hours, so there is usually nothing to back up except `deployment/.env`. The database is in the `bingo-data` volume.
