#!/usr/bin/env bash
# run-codex.sh — delegate deep-reading task to `codex exec`
#
# Usage:
#   run-codex.sh <input> [--out DIR] [--background]
#
# Arguments:
#   <input>           arxiv URL (https://arxiv.org/abs/<id> etc.) or local PDF path (required)
#   --out DIR         output directory (default: ~/papers/<slug>/)
#   --background      nohup-style background run; log to <out>/codex.log; prints PID and exits
#
# Environment:
#   CODEX_BIN         override `codex` binary path (default: `codex`)
#
# Exit codes:
#   0  success
#   1  missing / bad arguments
#   2  codex binary not found
#   3  could not derive slug from input

set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEMPLATE_DIR="$SKILL_DIR/assets"
RUNNER_PROMPT="$SKILL_DIR/CODEX_RUNNER.md"
CODEX_BIN="${CODEX_BIN:-codex}"

usage() {
  sed -n '2,18p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

# ---- Parse args ----
INPUT=""
OUT_DIR=""
BACKGROUND=0

while [ $# -gt 0 ]; do
  case "$1" in
    --out)         OUT_DIR="$2"; shift 2 ;;
    --background)  BACKGROUND=1; shift ;;
    -h|--help)     usage; exit 0 ;;
    --*)           echo "unknown flag: $1" >&2; usage >&2; exit 1 ;;
    *)
      if [ -z "$INPUT" ]; then INPUT="$1"; shift
      else echo "unexpected positional arg: $1" >&2; exit 1
      fi ;;
  esac
done

if [ -z "$INPUT" ]; then
  echo "error: <input> is required" >&2
  usage >&2
  exit 1
fi

# ---- Derive slug ----
derive_slug() {
  local in="$1"
  # arxiv URL?
  if [[ "$in" =~ arxiv\.org/(abs|pdf|html)/([0-9]{4}\.[0-9]{4,5}) ]]; then
    local id="${BASH_REMATCH[2]}"
    echo "arxiv-${id//./_}"
    return 0
  fi
  # Local PDF?
  if [[ "$in" =~ \.pdf$ ]]; then
    local fname; fname="$(basename "$in" .pdf)"
    # lower + kebab-case; drop non-[a-z0-9-]
    local slug
    slug="$(echo "$fname" | tr '[:upper:]' '[:lower:]' | tr ' _' '-' | tr -cd 'a-z0-9-' | tr -s '-')"
    if [ -z "$slug" ]; then return 1; fi
    echo "$slug"
    return 0
  fi
  return 1
}

if ! SLUG="$(derive_slug "$INPUT")"; then
  echo "error: could not derive slug from input: $INPUT" >&2
  exit 3
fi

# ---- Resolve output dir ----
if [ -z "$OUT_DIR" ]; then
  OUT_DIR="$HOME/papers/$SLUG"
fi
mkdir -p "$OUT_DIR"

# ---- Check codex binary ----
if ! command -v "$CODEX_BIN" >/dev/null 2>&1; then
  echo "error: '$CODEX_BIN' not found in PATH. Install codex CLI or set CODEX_BIN." >&2
  exit 2
fi

# ---- Build env for codex ----
export PAPER_INPUT="$INPUT"
export OUTPUT_DIR="$OUT_DIR"
export PAPER_SLUG="$SLUG"
export TEMPLATE_DIR="$TEMPLATE_DIR"

# ---- Run ----
run_foreground() {
  echo "→ Running codex for $INPUT"
  echo "  slug:   $SLUG"
  echo "  output: $OUT_DIR"
  # Feed the self-contained prompt via stdin
  "$CODEX_BIN" exec < "$RUNNER_PROMPT"
}

run_background() {
  local log="$OUT_DIR/codex.log"
  echo "→ Running codex in background"
  echo "  slug:   $SLUG"
  echo "  output: $OUT_DIR"
  echo "  log:    $log"
  nohup "$CODEX_BIN" exec < "$RUNNER_PROMPT" > "$log" 2>&1 &
  local pid=$!
  echo "  pid:    $pid"
  echo ""
  echo "Tail log with: tail -f \"$log\""
}

if [ "$BACKGROUND" -eq 1 ]; then
  run_background
else
  run_foreground
fi
