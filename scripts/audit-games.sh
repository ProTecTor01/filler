#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
ENGINE="$ROOT/game_engine"
PLAYER="$ROOT/solution/filler"
TOTAL_WINS=0
FAILED_SERIES=0
ENGINE_ERRORS=0

audit_case() {
  map=$1
  opponent_name=$2
  first_seed=$3
  wins=0
  run=0

  printf '\n%s против %s\n' "$map" "$opponent_name"
  while [ "$run" -lt 5 ]; do
    seed=$((first_seed + run))
    opponent="$ROOT/robots/$opponent_name"
    if [ $((run % 2)) -eq 0 ]; then
      side=p1
      p1=$PLAYER
      p2=$opponent
    else
      side=p2
      p1=$opponent
      p2=$PLAYER
    fi

    if output=$("$ENGINE" -f "$ROOT/maps/$map" -p1 "$p1" -p2 "$p2" -s "$seed" -q 2>&1); then
      status=0
    else
      status=$?
    fi
    first_score=$(printf '%s\n' "$output" | sed -n 's/^Player1.*:[[:space:]]*\([0-9][0-9]*\)[[:space:]]*$/\1/p' | tail -n 1)
    second_score=$(printf '%s\n' "$output" | sed -n 's/^Player2.*:[[:space:]]*\([0-9][0-9]*\)[[:space:]]*$/\1/p' | tail -n 1)

    if [ "$status" -ne 0 ] || [ -z "$first_score" ] || [ -z "$second_score" ] || \
      printf '%s\n' "$output" | grep -Eiq 'invalid|timeout|segfault|unexpected error'; then
      ENGINE_ERRORS=$((ENGINE_ERRORS + 1))
      printf 'seed=%s: ERROR\n%s\n' "$seed" "$output" >&2
    else
      if [ "$side" = p1 ]; then
        player_score=$first_score
        opponent_score=$second_score
      else
        player_score=$second_score
        opponent_score=$first_score
      fi
      if [ "$player_score" -gt "$opponent_score" ]; then
        result=WIN
        wins=$((wins + 1))
      else
        result=LOSS
      fi
      printf 'seed=%s %s: %s:%s %s\n' "$seed" "$side" "$player_score" "$opponent_score" "$result"
    fi
    run=$((run + 1))
  done

  TOTAL_WINS=$((TOTAL_WINS + wins))
  printf 'Итого: %s/5 побед\n' "$wins"
  if [ "$wins" -lt 4 ]; then
    FAILED_SERIES=$((FAILED_SERIES + 1))
  fi
}

audit_case map00 wall_e 4101
audit_case map01 h2_d2 4201
audit_case map02 bender 4301
audit_case map01 terminator 4401

if [ "$ENGINE_ERRORS" -gt 0 ] || [ "$FAILED_SERIES" -gt 0 ]; then
  printf '\nАудит не пройден: ошибок движка — %s, серий ниже 4/5 — %s\n' \
    "$ENGINE_ERRORS" "$FAILED_SERIES" >&2
  exit 1
fi
printf '\nАудит пройден: %s/20 побед, каждая серия не ниже 4/5.\n' "$TOTAL_WINS"
