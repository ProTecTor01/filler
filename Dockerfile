# syntax=docker/dockerfile:1

# The bundled official game_engine and robots are x86-64 ELF binaries.
# Pin the container architecture so Docker Desktop can emulate it on Apple Silicon.
ARG FILLER_PLATFORM=linux/amd64
FROM --platform=${FILLER_PLATFORM} node:20-bookworm-slim AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY tsconfig.json eslint.config.mjs ./
COPY src ./src
COPY test ./test
COPY scripts ./scripts
COPY visualizer ./visualizer
COPY filler ./filler
COPY docker_image ./docker_image
RUN chmod +x ./filler ./docker_image/linux_game_engine ./docker_image/linux_robots/*
RUN npm run check

FROM --platform=${FILLER_PLATFORM} node:20-bookworm-slim
WORKDIR /filler
COPY docker_image/maps ./maps
COPY docker_image/linux_robots ./robots
COPY docker_image/linux_game_engine ./game_engine
COPY --from=builder /app/dist ./solution/dist
COPY filler ./solution/filler
COPY scripts ./scripts
COPY visualizer ./visualizer
RUN chmod +x ./game_engine ./robots/* ./solution/filler
CMD ["/bin/bash"]
