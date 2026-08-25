# syntax=docker/dockerfile:1

# The bundled official game_engine and robots are x86-64 ELF binaries.
# Pin the container architecture so Docker Desktop can emulate it on Apple Silicon.
ARG FILLER_PLATFORM=linux/amd64
FROM --platform=${FILLER_PLATFORM} rust:1-bookworm AS builder
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY tests ./tests
COPY docker_image ./docker_image
RUN chmod +x ./docker_image/linux_game_engine ./docker_image/linux_robots/*
RUN rustup component add rustfmt clippy \
    && cargo fmt --all -- --check \
    && cargo clippy --all-targets -- -D warnings \
    && cargo test --all-targets \
    && cargo build --release --bin filler

FROM --platform=${FILLER_PLATFORM} debian:bookworm-slim
WORKDIR /filler
COPY docker_image/maps ./maps
COPY docker_image/linux_robots ./robots
COPY docker_image/linux_game_engine ./game_engine
COPY --from=builder /app/target/release/filler ./solution/filler
COPY scripts/audit-games.sh ./scripts/audit-games.sh
COPY visualizer ./visualizer
RUN chmod +x ./game_engine ./robots/* ./solution/filler ./scripts/audit-games.sh
CMD ["/bin/bash"]
