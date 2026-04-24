# Deep-Reading Skill for Claude Code

A [Claude Code](https://docs.claude.com/en/docs/claude-code) skill for in-depth reading of English research papers in **operations research, power optimization, machine learning, AI agents, economics, and market analysis**. Produces a self-contained interactive bilingual (English original + Chinese close reading) HTML notebook with KaTeX-rendered math, paragraph-level analysis cards, highlights, reflections, and selective Markdown export.

## What it produces

A single self-contained folder at `~/papers/<paper-slug>/`:

- `index.html` — interactive bilingual close-reading notebook
- `styles.css`, `interactive.js` — assets (copied from this skill on each run)
- `meta.json` — paper metadata

Open `index.html` in any modern browser; everything works offline. `localStorage` persists your highlights, reflections, and pinned (📌) segments across sessions.

### Two-tab layout

- **Part 1 · Whole-paper overview** — single-column prose with five clearly-colored sections: problem to solve, core idea & method, main difficulties, worked mini-example, experimental highlights.
- **Part 2 · Per-segment close reading** — two-column layout. Left is the verbatim English paragraph (kept byte-identical to the source). Right is a stack of cards: paragraph analysis (always expanded), Chinese translation (folded), worked example, theorem analysis, formula breakdown. Sidebar TOC for jumping by section; pinned segments appear indented under their section.

## Install

This skill lives at `~/.claude/skills/deep-reading/`. To install on a new machine:

```bash
git clone https://github.com/shaoze-li/reading_skills.git ~/.claude/skills/deep-reading
```

That's the entire setup — Claude Code discovers the skill on next start.

### Update later

```bash
cd ~/.claude/skills/deep-reading && git pull
```

## Usage

Send Claude Code any of these together with an arxiv URL or a local PDF path:

| Trigger | |
|---|---|
| Slash command | `/deep-reading <source>` |
| Chinese keywords | `精读`, `深度阅读`, `论文精读` |
| English keywords | `deep reading`, `deep-read` |

### Examples

```text
/deep-reading https://arxiv.org/abs/2310.12345
/deep-reading ~/Downloads/opf-socp.pdf
精读 https://arxiv.org/abs/2401.99999 --codex --background
```

### Flags

| Flag | Effect |
|---|---|
| `--codex` | Delegate to `codex exec` via `bin/run-codex.sh` (saves Claude tokens for long papers) |
| `--background` | (with `--codex`) run async, log to `~/papers/<slug>/codex.log` |
| `--out <dir>` | Override output directory (default `~/papers/<slug>/`) |

## Iterative deepening (Plan C)

After the initial run, ask Claude in plain language to deepen specific segments — it edits the existing `index.html` in place without re-running the whole pipeline:

- "Deepen the theorem card on s-030"
- "Add a numerical example to Lemma 4.3"
- "Rewrite all theorems in Section 3 at high difficulty"
- "Drop all translation cards"

This works for any paper produced by the skill.

## Architecture (v4)

- **Direct HTML output.** Claude (or Codex) writes the full HTML in one shot. No JSON intermediate, no template substitution, no Python or Perl required.
- **Verbatim original text.** Every left-column paragraph is byte-identical to the source. All paraphrase, analysis, and translation lives in the right-side cards.
- **Semantic segmentation.** Multiple natural paragraphs may be merged into a single segment when they form one semantic unit (e.g. a three-paragraph definition, a theorem plus an explanatory remark). Theorem and proof are still kept as separate segments.
- **Translation on every segment**, folded by default. One click to expand when needed.
- **Difficulty tiers** scale analysis depth and card set:

  | Difficulty | Trigger | `analysis` length | Mandatory cards |
  |---|---|---|---|
  | Low | Intro / Related Work / Experiments / Conclusion | 4–6 sentences | translation (folded) |
  | Medium | Definition / Remark / auxiliary Proposition / Algorithm | 6–10 sentences | translation; example/formula optional |
  | **High** | **Theorem / Lemma / Main Proposition / Corollary** | **10–20 sentences** | translation + example with concrete numbers + theorem (insight + walk-through) + formula |
  | Proof (`kind="proof"`) | Inlined proof block | 8–12 sentences | translation + key-transformation formula |

- **Long-formula display mode.** Formulas with long subscripts, sums, or derivation chains use `$$...$$` with `\begin{aligned}`; CSS adds horizontal scroll fallback for any that still overflow.
- **Two-column PDF handling.** When the PDF is detected as double-column, content is rearranged left-then-right before segmentation. A content-completeness gate (every theorem present, appendix non-empty, last paragraph complete) runs before writing files.
- **Appendix proof inlining.** Main-body theorems with "Proof. See Appendix X." get the appendix proof pulled in as the next segment, with `seg-section` noting the source.
- **Section-level TOC.** Sidebar shows section labels (clickable). Pinned (📌) segments appear indented under their section.
- **Tabs + URL hash sync.** Part 1 / Part 2 in one page, switchable; `#part1`, `#part2`, `#s-NNN` deep links work.

## File structure

```
deep-reading/
├── SKILL.md                       # Entry point: frontmatter + Claude execution rules
├── CODEX_RUNNER.md                # Self-contained prompt for codex exec
├── README.md                      # This file
├── bin/
│   └── run-codex.sh               # Shell wrapper for codex exec --background
├── assets/
│   ├── html-skeleton.html         # Page skeleton (toolbar, KaTeX CDN, empty content holes)
│   ├── styles.css                 # Two-column + cards + highlights + TOC + print
│   └── interactive.js             # Runtime UI injection, TOC build, tabs, hashes, export
└── references/
    ├── analysis-framework.md      # Part 1 prose framework + Part 2 card rules + difficulty tiers
    ├── theorem-patterns.md        # Per-domain proof template phrases (OR, ML, RL, econ)
    └── paper-ingest.md            # arxiv HTML / PDF ingestion + appendix proof inlining + completeness gate
```

## Output structure (per paper)

```
~/papers/<paper-slug>/
├── index.html       # main artifact (open in browser)
├── styles.css       # copied from assets/
├── interactive.js   # copied from assets/
├── meta.json        # {title, authors, source, slug, generated_at, backend, segment_count}
└── codex.log        # only when --codex --background
```

The `<paper-slug>` rule:

- arxiv URL → `arxiv-<id-with-underscores>` (e.g. `arxiv-2310_12345`)
- local PDF → kebab-case of the filename without extension

## Interactive features (in the produced HTML)

- **Highlight** — select text in the original column, choose yellow / red from the floating menu. Persisted to `localStorage`.
- **Reflection** — click the 💭 button at the bottom of any segment, type freely, click outside to save. Persisted.
- **Pin (📌)** — mark a segment as important; it appears indented under its section in the sidebar TOC.
- **Select & export** — toggle select mode, tick the segments you want, click "Export selected" to download a Markdown file containing the original text, expanded card bodies, and your reflections.
- **Reading progress** — top-of-page bar that fills as you scroll.

## Domains tested

- Operations Research / Power Systems Optimization (OPF, SOCP / SDP relaxations, unit commitment)
- Machine Learning (generalization bounds, optimization rates, NTK, MoE)
- Reinforcement Learning / AI Agents (regret, value / policy iteration, ReAct)
- Economics / Mechanism Design / Markets (VCG, Myerson, equilibrium existence, two-settlement)
- Stochastic Optimization / Game Theory (variance reduction, no-regret, (λ,μ)-smoothness)

## Notes

- The skill is a Claude Code skill, not a CLI tool. It runs *inside* a Claude Code session.
- Output and memory directories (`~/papers/`, `~/.claude/projects/.../memory/`) are per-machine and **should not** be synced across machines.
- `bin/run-codex.sh` requires `bash` and the `codex` CLI on `PATH`. Skip the `--codex` flag if you don't have Codex set up.

## License

MIT.
