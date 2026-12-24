# Deployment

Good Bingo is a server and a site of static files. The simplest way to put them online is at one address, for example `bingo.example.com`. You need a machine that is always on, with [Docker](https://docs.docker.com/engine/install/), and a domain that points to it. The site is also built with Docker, so nothing else has to be installed.

First, get the code and set `DOMAIN` and `STORAGE_KEY` in `deployment/.env`:

```sh
git clone https://github.com/ogueta93/good-bingo.git
cd good-bingo
cp deployment/.env.example deployment/.env
```

Then follow one of these, depending on whether the machine already has a web server.

## On a machine of its own

Ports 80 and 443 must be free and reachable from the internet.

```sh
docker compose -f deployment/compose.yaml up -d --build
```

This also starts Caddy, which serves the site, forwards the rest to the server and obtains the HTTPS certificate by itself.

To update, run `git pull` and the same command.

## Behind Apache, next to other sites

You need Certbot and the Apache modules `headers`, `proxy`, `proxy_http`, `proxy_wstunnel` and `ssl`.

1. Start only the server. It listens on port 17690 of the machine itself; set `SERVER_PORT` to use another.

   ```sh
   docker compose -f deployment/compose.yaml up -d --build bingo-server
   ```

2. Build the site into the folder that Apache will serve.

   ```sh
   sudo install -d -m 755 -o "$USER" /var/www/good-bingo
   docker build -f deployment/site/Dockerfile \
     --build-arg VITE_SERVER_URL=https://bingo.example.com \
     --output /var/www/good-bingo .
   ```

3. Copy `deployment/apache/good-bingo.conf` to `/etc/apache2/sites-available/`, set the domain in it, and the port if you changed it, and enable it.

   ```sh
   sudo a2ensite good-bingo
   sudo apache2ctl configtest && sudo systemctl reload apache2
   sudo certbot --apache -d bingo.example.com --redirect
   ```

To update, run `git pull` and repeat the two Docker commands.

Every connected device keeps one Apache worker busy. The default limit of 150 is shared with the other sites, so raise `MaxRequestWorkers` for very large parties.

With another web server, serve the same folder, answer unknown addresses with `index.html`, and forward `/api` and its WebSocket upgrades to the server. The proxy must add the client's address at the end of `X-Forwarded-For`; if there is another one in front of it, such as a CDN, configure yours to pass on the real client address, or everyone will share the same limits.

## After an update

Games in progress continue after a few seconds, unless the new version changes how sessions are stored. Check the server at `https://bingo.example.com/health`, which answers with status 200.

## Site and server at different addresses

The site can live anywhere, such as a static hosting. Build it with `VITE_SERVER_URL=https://<server> npm run build` in `web/`, publish `web/dist`, and set `ALLOWED_ORIGINS` to the address of the site.

## Configuration

### Server

An invalid value stops the server at startup with a message that names the variable.

| Variable | Default | Description |
| --- | --- | --- |
| `BIND_ADDRESS` | `127.0.0.1:8080` | Address and port to listen on. The container uses `0.0.0.0:8080` |
| `DATABASE_PATH` | `./data/bingo.sqlite` | SQLite file, created if missing |
| `STORAGE_KEY` | none | Encrypts the stored sessions. At least 32 characters |
| `ALLOWED_ORIGINS` | `http://localhost:7069` | Sites that can use the server, separated by commas. Compose takes it from `DOMAIN` |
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
| `VITE_BASE_PATH` | `/` | Path where the site is served, for example `/good-bingo/` |
| `VITE_ALLOW_INSECURE_HTTP` | `false` | Allows an `http://` server on another machine. Only for a private network |

## Security

- **In transit:** connections from other machines must use HTTPS and secure WebSockets. The server and the site build refuse anything else unless told otherwise.
- **At rest:** sessions are encrypted with `STORAGE_KEY`. Keep a copy of the key: stored sessions cannot be read without it.
- **Access:** only the allowed sites can use the server from a browser. Each device has its own token, and the server stores only its hash.
- **Abuse:** wrong codes, new sessions, connections and commands are limited. A large distributed attack has to be stopped in front of the server.
- **Exposure:** the server's port is published only on its own machine, and the containers run without extra privileges.

## Backups

Sessions last hours, so there is usually nothing to back up except `deployment/.env`. The database is in the `bingo-data` volume.
