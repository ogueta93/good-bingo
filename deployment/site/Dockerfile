FROM node:24-slim AS builder
WORKDIR /build/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web ./
ARG VITE_SERVER_URL
RUN npm run build

# The site inside Caddy, for the compose file.
FROM caddy:2-alpine AS caddy
COPY deployment/Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /build/web/dist /srv

# Only the files, for another web server.
FROM scratch AS files
COPY --from=builder /build/web/dist /
