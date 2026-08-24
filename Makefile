.PHONY: all build test lint check clean

all: build

build:
	npm ci
	npm run build
	chmod +x filler

test:
	npm test

lint:
	npm run lint

check:
	npm run check

clean:
	npm run clean
