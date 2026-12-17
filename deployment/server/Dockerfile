FROM rust:1-slim-trixie AS builder
WORKDIR /build
COPY Cargo.toml Cargo.lock ./
COPY crates ./crates
RUN cargo build --release --locked -p bingo-server

FROM debian:trixie-slim
RUN useradd --system --uid 10001 --home-dir /data bingo \
    && mkdir -p /data \
    && chown bingo /data
COPY --from=builder /build/target/release/bingo-server /usr/local/bin/bingo-server
USER bingo
ENV BIND_ADDRESS=0.0.0.0:8080 \
    DATABASE_PATH=/data/bingo.sqlite
VOLUME ["/data"]
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/bingo-server"]
