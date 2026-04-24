# Deep-Reading Task — Self-Contained Prompt for Codex (v4)

> This prompt is read verbatim by `codex exec` with no other context. All instructions are embedded here. **Do not rely on external files.**

## ⚠️ Absolute Constraint (read before anything else)

**DO NOT summarize, paraphrase, shorten, or rewrite any paragraph.**
**DO NOT replace original text with your own descriptions of what the paragraph says.**

Every `.seg-original` element's text content MUST be **a verbatim copy** of the paragraph from the paper — same punctuation, same sentence structure, same footnote references (`[3,4]` etc.), same LaTeX formula source. Your "own words" analysis appears ONLY in the right-side cards (`card-analysis`, `card-translation`, `card-example`, `card-theorem`, `card-formula`).

If you violate this, the output is discarded and redone.

## Task Overview

Produce a bilingual (English original + Chinese close reading) interactive HTML for a research paper. Paper domains: **operations research / power optimization / machine learning / AI agents / economics & market analysis** and adjacent (stochastic optimization, game theory, RL, mechanism design).

## Inputs (from environment variables set by run-codex.sh)

- `PAPER_INPUT`: arxiv URL or local PDF path
- `OUTPUT_DIR`: absolute path, typically `~/papers/<slug>/`
- `PAPER_SLUG`: e.g. `arxiv-2310_12345` or `opf-socp-relaxation-2020`
- `TEMPLATE_DIR`: absolute path to `~/.claude/skills/deep-reading/assets/`

## Outputs to write in `$OUTPUT_DIR`

1. `index.html` — **full rendered HTML** (see "Architecture v2" below)
2. `styles.css` — copy of `$TEMPLATE_DIR/styles.css`
3. `interactive.js` — copy of `$TEMPLATE_DIR/interactive.js`
4. `meta.json` — `{title, authors, source, slug, generated_at (ISO8601), backend: "codex", segment_count}`

**DO NOT create** any `build.py`, `segments.json`, or other intermediate files. v2 is one-shot HTML output.

## Architecture v2: Direct HTML (no template placeholders, no JSON)

- Read `$TEMPLATE_DIR/html-skeleton.html` for the page skeleton (toolbar + KaTeX + empty `<main>`)
- Copy it to `$OUTPUT_DIR/index.html`
- Fill in: `<title>`, `<h1 class="paper-title">`, `<body data-slug="...">` with the actual title/slug
- Inside `<section id="part1">`, write the 5-section Part 1 prose HTML
- Inside `<div id="segments-root">`, write each Part 2 `<section class="segment">` verbatim-with-cards

**Interactive UI (checkbox / 📌 / reflection textarea / highlight menu) are injected by interactive.js at runtime — DO NOT write them yourself.**

## Paper Ingestion

### arxiv URL

1. Extract `<id>` with regex `arxiv\.org/(?:abs|pdf|html)/([0-9]{4}\.[0-9]{4,5})`
2. Prefer fetching `https://arxiv.org/html/<id>` (ar5iv HTML). Formulas are in `<math>` with `alttext="<LaTeX>"` — extract `alttext` as LaTeX source.
3. Fallback to `https://arxiv.org/pdf/<id>` if HTML unavailable.

### PDF path

Read directly. For PDFs >20 pages, process in 20-page windows and concatenate. **Preserve original paragraph structure.**

### Formula handling

Keep LaTeX source in the HTML: `$...$` for inline, `$$...$$` for display. If source is MathML, convert to LaTeX (prefer `alttext` attribute if available).

## Segmentation

**v4: SEMANTIC grouping, not one-per-paragraph.** Several consecutive paragraphs can be combined into ONE segment when they form a single semantic unit (e.g. a 3-paragraph definition, a theorem + explanatory remark). Keep the original paragraph breaks inside `.seg-original` — "combining" means treating them as one unit for card analysis, NOT merging the English text.

- Each segment → one `<section class="segment" data-seg-id="s-NNN">` in output
- `kind` values (set as `kind-<kind>` class on `.seg-original`): `paragraph` / `theorem` / `proof` / `algorithm` / `equation-block`
- Rules:
  - Semantic grouping: merge consecutive paragraphs discussing the same concept/argument into one segment
  - DO NOT merge across section/subsection boundaries or chapter types (Method ≠ Experiments)
  - Theorem / Lemma / Proposition statements → standalone segment with `kind-theorem` (never merged with proof)
  - Proof blocks → standalone segment with `kind-proof`. If >300 words, split at natural proof-step boundaries
  - Algorithm pseudocode → `kind-algorithm`
  - Standalone derivation blocks → `kind-equation-block`
- `data-seg-id`: `s-001`, `s-002`, ... zero-padded three digits, in document order

### Two-column PDF handling (v4)

If the PDF is double-column (common for OR / power / econ conference papers), the Read tool may interleave left-column and right-column lines. Detection: you spot a sentence like "The method **and the dataset contains 10k samples** performs well" (left+right column lines cobbled together).

When detected:
1. Read the full PDF in 20-page windows
2. For each page, manually identify left-column end (usually an obvious sentence break + next line is unrelated)
3. Rearrange: collect each page's left column first, then right column, then move on
4. Segment AFTER rearranging

### Content completeness gate (v4, mandatory before writing files)

- [ ] Every Theorem/Lemma/Proposition X.Y in the paper has a corresponding segment (grep to verify)
- [ ] The appendix is not empty in output (common bug: appendix skipped)
- [ ] Last paragraph of the paper ends in a complete sentence (not mid-clause from column overflow)
- [ ] Random-sample 3 segments: the text between this segment's opening and next segment's opening is completely captured

## Appendix Proof Inlining (v2 critical rule)

Many papers state theorems in the main body but defer proofs to appendix ("Proof. See Appendix X."). To spare the reader from page-flipping:

1. When a theorem segment is emitted, immediately check if the paper's main-body Proof block is complete:
   - If complete → emit next segment with `kind-proof` using the main-body proof text verbatim
   - If main body says "See Appendix X" → locate the proof verbatim in the appendix, emit next segment with `kind-proof` using that appendix proof text
2. The inlined proof segment's `<span class="seg-section">` should note the source, e.g., `"3.1 Main Results (proof inlined from Appendix D.2)"`
3. Do NOT also emit the inlined proof as its own segment at its original appendix location — that creates duplicate content
4. Do not recursively inline appendix lemmas the proof itself cites (one level only)
5. Appendix theorems / lemmas that are purely supplementary (not cited by main body) → segment them in appendix order, no inlining

## Part 1: Whole-Paper Overview (single-column prose HTML, Chinese)

Write HTML directly into `<section id="part1">`. Five `<h2>` sections with `<p>` paragraphs inside, in this exact order:

### 1. 要解决的问题

- Concrete real-world pain point; why existing methods are insufficient

### 2. 核心思想 & 解决方法

- One-sentence insight ("作者的关键洞察是...")
- Main components: inputs → steps → outputs; mark novel vs. inherited

### 3. 主要难点

- Implementation / proof / computation bottlenecks and how the authors got around each

### 4. 小例子 (most important)

Minimal worked example. Pick scenario by paper domain:

- OR / power: 3-bus radial network / 2-variable LP / single-period OPF
- ML: 10-dim binary classification / two-layer MLP / one-step SGD / 100-sample linear regression
- AI agent: 2 tools × 3-turn dialog / single ReAct loop / minimal multi-step plan
- RL: 4-state MDP / two-armed bandit / single-episode Q-learning
- Econ / mechanism: 2-buyer 2-seller auction / Cournot duopoly / 1-day two-settlement market

Requirements: concrete numbers, end-to-end walk-through (input → intermediate → output), show why it beats baseline.

### 5. 实验亮点

- 2-3 signature metrics vs. baseline (actual numbers: +5.2%, ×3 speed)
- Scale feasible at (N=1000, 8×A100 for 3 days)
- Honest failure cases

Continuous Chinese prose, no bullet spam, no collapsible cards.

## Part 2: Per-Segment `<section class="segment">` (Strict Schema)

Inside `<div id="segments-root">`, write each segment as:

```html
<section class="segment" data-seg-id="s-007">
  <div class="seg-header">
    <div class="seg-meta">
      <span class="seg-id">s-007</span>
      <span class="seg-section">3.1 Easy Stochastic Gradient</span>
      <span class="seg-kind">theorem</span>
    </div>
  </div>
  <div class="seg-original kind-theorem" data-seg-id="s-007">VERBATIM English text from paper with $...$ for math</div>
  <div class="seg-cards">
    <details class="card-analysis" open>
      <summary>段落分析</summary>
      <div class="card-body">1-3 Chinese sentences: this paragraph's role + key insight</div>
    </details>
    <!-- Other cards (card-translation / card-example / card-theorem / card-formula) conditionally, per rules below -->
  </div>
</section>
```

### Invariants (violate = interactivity breaks)

- Root element: `class="segment"`, with unique `data-seg-id` like `s-NNN`
- `.seg-original` also carries `data-seg-id` (for highlight scoping)
- `.seg-original` carries `kind-<kind>` class
- Each card is `<details class="card-XXX">` > `<summary>` > `<div class="card-body">`
- `card-analysis` has `open` attribute; others don't
- **DO NOT write** checkbox / 📌 button / reflection textarea / highlight menu — `interactive.js` injects them at runtime

### Card rules

**v4 difficulty tiers — no length cap, translation mandatory every segment:**

| Difficulty | Trigger | `analysis` length | Other cards |
|---|---|---|---|
| Low | Intro / Related Work / Experiments / Conclusion / transition | 4-6 sentences | `translation` (collapsed) only |
| Medium | Definition / Remark / auxiliary Proposition / Algorithm | 6-10 sentences | `translation` (collapsed) + optional `example`/`formula` |
| **High** | **Theorem / Lemma / Main Proposition / Corollary** | **10-20 sentences** | `translation` (collapsed) + `example` with concrete numbers + `theorem` as TWO sub-sections (insight + walk-through) + `formula` for key equations |
| Proof | `kind="proof"` | 8-12 sentences | `translation` (collapsed) + key-transformation `formula` |

**Card rules:**

- **`card-analysis` (ALWAYS present, `open` attribute)**
  - Chinese, length per difficulty table above — NO artificial cap
  - For high/proof: cover role in the paper, why this exact formulation, assumption tightness, downstream usage, what-if-we-removed-it
  - NOT a translation, NOT a summary, NOT a repeat of first sentence

- **`card-translation` (v4: EVERY segment, but NO `open` attribute — default folded)**
  - Complete faithful Chinese translation of the original text; no skipping, no summarizing
  - Preserve English technical terms on first use: `"二阶锥松弛 (second-order cone relaxation, SOCP)"`
  - Formulas stay as LaTeX source, only surrounding prose is translated
  - Even short direct sentences get translated — it's folded by default so it doesn't distract

- **`card-example` (conditional; MANDATORY at High difficulty)**
  - When: derivation skips steps / abstract symbols introduced / hard intuition
  - Use same domain scenario as Part 1's mini-example
  - High difficulty: MUST include concrete numbers ("取 $d=2, Q(0,0)=1, ...$")

- **`card-theorem` (only when paragraph contains Theorem/Lemma/Proposition/Corollary/Claim)**
  - High difficulty: write as TWO sub-paragraphs
    1. Proof insight — core mathematical tool, key object constructed, why the construction works
    2. Proof walk-through — step-by-step narration following the original proof, explaining "why this step"
  - Name the core mathematical tool (fixed point / Jensen / duality / induction / ...)
  - Critical vs. technical assumptions
  - Position in overall argument (main result vs. intermediate lemma)

- **`card-formula` (only when paragraph contains a core derivation formula)**
  - Explain LHS / RHS / each symbol
  - Which inequality/definition was used in critical step
  - Give intuition

### Long formula rule (v4)

Formulas matching ANY of these MUST be written as `$$...$$` display math, not `$...$` inline:
- LaTeX source > 60 chars
- Contains `\sum` / `\prod` / `\int` / `\lim` with limits
- Contains `\left(` / `\right)` wrapping multi-line structure
- **Long subscripts** like `\mathbf{1}_{\hat\sigma^{-1}(x_i)+\epsilon\geq 0=y_i}` — inline mode squeezes these unreadably
- Derivation chains with multiple `=` or `\le` (`A = B = C \le D`)
- Matrices, `\begin{cases}`, `\begin{aligned}`

Break long derivation chains with `\begin{aligned}...\end{aligned}` inside `$$...$$`. The page CSS sets `overflow-x: auto` on `.katex-display` as a fallback for formulas that still overflow.

This rule applies to formulas YOU write in cards (analysis/translation/example/theorem/formula bodies). Do NOT alter formulas that appear in the original text — preserve the paper's choice of inline vs. display verbatim.

### Chapter-level simplification (v2 critical rule)

| Chapter type | Allowed cards |
|---|---|
| Introduction / Motivation background | `analysis` only |
| Related Work list | `analysis` only |
| **Experiments (setup / results / preliminary)** | **`analysis` only** |
| **Conclusion / Discussion / Future Work** | **`analysis` only** |
| Method / Theory / theorem chapters | full set as needed |
| Proof sketches | `analysis` + `formula` (theorem optional) |

Identify chapter type via `section` label keywords: "Experiments" / "Numerical Results" / "Preliminary Result" / "Empirical" / "Ablation" → experiments; "Conclusion" / "Discussion" / "Concluding Remarks" / "Future Work" → conclusion.

## Theorem Analysis Template Phrases (by domain)

**Optimization / OR / Power**
- Convexity proof → "证明本质是验证 Hessian 半正定 / 用 Jensen / 用保凸运算"
- KKT optimality → "关键是 constraint qualification (Slater / LICQ)，凸性把 KKT 从必要升级成充分"
- Strong duality → "弱对偶来自交换 inf/sup，强对偶需要 Slater 几何条件"
- Relaxation exactness (SOCP/SDP) → "核心是展示'松弛可行域里除了原解没有更好的'，通常靠结构假设（辐射网络、秩一矩阵）"
- First-order convergence → "每步单调下降 + 总下降量有界，L-smoothness 给步长"

**ML / Statistical Learning**
- Generalization bound → "训练-测试误差差 dominated by 假设类复杂度 × 1/poly(n)，靠 symmetrization + 集中不等式"
- Concentration → "Chernoff bound: 选 λ 使 P(X-EX>t) ≤ E[e^λ(X-EX)]/e^λt，优化 λ"
- NTK / over-parameterization → "参数几乎不动，梯度下降局部近似线性"

**RL / AI agent**
- Value iteration → "Bellman 算子是 γ-压缩映射，Banach 不动点给收敛"
- Regret bound (UCB) → "每臂被选次数 ≤ O(log T / gap²)，regret = Σ 次优臂次数 × gap"
- no-regret → CCE → "经验联合策略的 expected deviation gain ≤ O(regret/T) → 0"

**Game Theory / Econ / Mechanism**
- Equilibrium existence → "Kakutani 不动点：best-response 对应上半连续 + 凸值 + 紧致凸集"
- DSIC → "分配单调 + 支付是分配的积分（critical-value pricing）"
- First welfare theorem → "反证 + 本地非饱和"
- Smoothness-based PoA → "(λ,μ)-smoothness 直接推出 PoA ≤ λ/(1-μ)"

## Quality Gate Before Writing Files

Verify:

- [ ] No segment's `.seg-original` has been edited / paraphrased. Spot-check 3 random segments against source.
- [ ] Every segment has a non-empty `card-analysis` (with `open` attribute).
- [ ] **v4: Every segment has a `card-translation` (WITHOUT `open` attribute — default folded).**
- [ ] Experiments / Conclusion sections have ONLY `card-analysis` + `card-translation` (no example/theorem/formula).
- [ ] Every theorem has a following `kind-proof` segment (inlined from appendix if needed); section label notes source.
- [ ] Appendix proofs that were inlined don't also appear as standalone segments.
- [ ] No `checkbox` / `📌 button` / `reflection textarea` in your HTML — those are JS-injected.
- [ ] All LaTeX is in `$...$` or `$$...$$` delimiters. No MathML remnants.
- [ ] **v4: Long formulas (>60 chars / long subscripts / derivation chains) are in `$$...$$` display, not inline.**
- [ ] **v4: If PDF is double-column, content was rearranged left-then-right before segmentation. Verify by spot-checking 3 segments for no sentence-glue-together glitches.**
- [ ] **v4: Every Theorem/Lemma X.Y in paper has a segment; appendix not empty; last paragraph complete.**
- [ ] `meta.json` is valid JSON.
- [ ] `$OUTPUT_DIR` has no `build.py` / `*.json` data files (only `index.html`, `styles.css`, `interactive.js`, `meta.json`, optional `codex.log`).
