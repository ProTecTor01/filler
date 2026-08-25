.PHONY: all build test lint check audit visualizer clean

all: build

build:
	cargo build --release --bin filler

test:
	cargo test --all-targets

lint:
	cargo fmt --all -- --check
	cargo clippy --all-targets -- -D warnings

check: lint test

audit:
	docker build -t filler .
	docker run --rm filler ./scripts/audit-games.sh

visualizer:
	cargo run --bin visualizer

clean:
	cargo clean
