---
name: deep-reading
description: 精读英文论文（运筹学 / 电力优化 / 机器学习 / AI agent / 经济学与市场分析 及相邻领域），产出交互式双语 HTML（Tab 切换 Part1/Part2 + 精简侧边目录 + 高亮 + 感悟 + 选择导出）。触发词：/deep-reading、精读、深度阅读、论文精读、deep reading，搭配 arxiv URL 或本地 PDF。长论文可 --codex 委派给 codex exec 省 Claude token。架构 v4：语义切段（多段合并）、每段必出翻译（默认折叠）、长公式 display 模式、双栏 PDF 按栏处理、章节级 TOC。
version: 4.0.0
---

# Deep-Reading Skill (v3)

## ⚠️ 最高优先级硬约束（读完再动手）

> **DO NOT summarize, paraphrase, shorten, or rewrite any paragraph.**
> **DO NOT replace original text with your own descriptions of what the paragraph says.**

每段 `<div class="seg-original">` 里的英文，必须是从论文里**逐字复制**的原文。不改标点、不合段、不删从句、不跳过脚注引用、不做"同义改写"。公式保留 LaTeX 源码（`$...$` / `$$...$$`）。所有"用自己的话"的成分**只能出现在右栏卡片里**（analysis / translation / example / theorem / formula）。

违反这条约束的 HTML 直接作废重做，不要心疼 token。

## 触发条件

用户消息**任一**匹配：

- 斜杠命令 `/deep-reading`
- 中文关键词：`精读` / `深度阅读` / `论文精读`
- 英文关键词：`deep reading` / `deep-read`

且同时提供**论文来源**：arxiv URL 或本地 PDF 路径。

## 参数

```
/deep-reading <arxiv-url-or-pdf-path> [--codex] [--background] [--out <dir>]
```

- `--codex`：委派给 `bin/run-codex.sh` 跑 `codex exec`
- `--background`：仅在 `--codex` 下有意义，日志到 `<out>/codex.log`
- `--out <dir>`：默认 `~/papers/<paper-slug>/`

`<paper-slug>` 规则：arxiv 用 `arxiv-<id-下划线>`（点号替换为下划线），PDF 用文件名 kebab-case。

## 架构 v2：Claude 直接产出 HTML

**v1 用模板 + JSON 占位符 + 外部脚本填充，已废弃**。v2 改为 Claude 直接把完整 HTML 写出来，不经过 JSON 序列化，不需要 Python/Perl/Node 中介。

### 为什么改：

- v1 的 JSON 里 LaTeX 反斜杠要翻倍转义，出错面大
- v1 需要外部脚本做字符串替换（Windows 环境 Python 不可用）
- v2 失败面更小、更快、更可读

### 交互功能怎么保证：

**Claude 只写静态部分**（原文 + 卡片）。感悟框、选择 checkbox、段级重点按钮、高亮菜单——**全部由 `interactive.js` 在页面加载时扫描 `.segment` 元素运行时注入**。Claude 只要遵守 HTML schema（见下节），交互就工作。

## Claude 原生执行流程（v2）

1. **解析输入**：arxiv URL → 提取 `<id>` 优先抓 `https://arxiv.org/html/<id>`（ar5iv HTML 版公式齐全），fallback 到 `/pdf/<id>`；PDF 路径用 `Read` 工具直读。
2. **抓正文并切段**：详见 `references/paper-ingest.md`。**v2 新增**：附录证明要 inline 回定理段后面（见 paper-ingest.md 的附录证明 inline 规则）。
3. **生成 Part 1（五节 HTML）**：按 `references/analysis-framework.md`，单栏连贯叙述，中文：
   - 要解决的问题
   - 核心思想 & 解决方法
   - 主要难点
   - 小例子（按论文领域选场景）
   - 实验亮点
4. **生成 Part 2（每段一个 `<section class="segment">`）**：
   - 原文放 `.seg-original`（逐字）
   - 决定哪些卡片非空（`analysis` 必出，其他按规则；**Experiments / Conclusion 章节只出 `analysis`**）
   - 按下方 Golden Snippet 的结构写完整 HTML
5. **拼页面**：
   - 读 `assets/html-skeleton.html` 作为起点
   - 用 Edit 工具（或 Write 一整份）把 Part 1 HTML 插入 `<section id="part1">` 里，Part 2 所有 `<section class="segment">` 插入 `<div id="segments-root">` 里
   - 填入 `<title>`、`<h1 class="paper-title">`、`<body data-slug="...">` 三处的论文标题和 slug
6. **拷贝资产**：`assets/styles.css` 和 `assets/interactive.js` 拷到输出目录（和 index.html 同级）
7. **写 meta.json**：`{title, authors, source, slug, generated_at, backend: "claude", segment_count}`
8. **回报**：`file:///` 路径给用户

## HTML 输出 Schema（必须严格遵守）

### 顶层骨架（html-skeleton.html 里已经写好，Claude 只填内容）

```html
<body data-slug="<paper-slug>">
  <header class="toolbar">...（不动）...</header>
  <main>
    <section id="part1" class="part-one">
      <h1 class="part-title">Part 1 · 整体通读</h1>
      <!-- Claude 在这里写 5 个 <h2>...</h2><p>...</p> -->
    </section>
    <section id="part2" class="part-two">
      <h1 class="part-title">Part 2 · 段落精读</h1>
      <div id="segments-root">
        <!-- Claude 在这里依次写每个 <section class="segment">...</section> -->
      </div>
    </section>
  </main>
  <script src="interactive.js"></script>
</body>
```

### Golden Snippet：每个精读段照抄这个结构

```html
<section class="segment" data-seg-id="s-007">
  <div class="seg-header">
    <div class="seg-meta">
      <span class="seg-id">s-007</span>
      <span class="seg-section">3.1 Easy Stochastic Gradient</span>
      <span class="seg-kind">theorem</span>
    </div>
  </div>
  <div class="seg-original kind-theorem" data-seg-id="s-007">Theorem 3.9. With respect to $(\Omega, \mathcal{F}, \mathbb{P})$, for any good tuple $(f, \sigma, \hat{\sigma})$, if ...（论文里的原文逐字）</div>
  <div class="seg-cards">
    <details class="card-analysis" open>
      <summary>段落分析</summary>
      <div class="card-body">全文 main result——ESG 无偏性的充分条件定理。</div>
    </details>
    <details class="card-translation">
      <summary>中文翻译</summary>
      <div class="card-body">定理 3.9. ...</div>
    </details>
    <details class="card-theorem">
      <summary>定理分析</summary>
      <div class="card-body">证明思路：先用 Prop 3.3 验证...</div>
    </details>
    <!-- example / formula 按需，缺省不写 -->
  </div>
</section>
```

### 必须遵守的不变量（违反 = 交互失效）

| 不变量 | 为什么 |
|---|---|
| 每个 section 根元素 `class="segment"` | JS 查询入口 |
| 每段唯一 `data-seg-id="s-NNN"`（001、002...三位数补齐） | localStorage key 依赖唯一性 |
| 同一 `data-seg-id` 复制在 `.seg-original` 上 | 高亮菜单判断所在段 |
| `.seg-original` 加 `kind-<kind>` class | 样式区分 theorem / proof / algorithm 等 |
| 每个卡片是 `<details class="card-XXX">` + `<summary>` + `<div class="card-body">` | 导出和展开依赖这个结构 |
| `analysis` 卡片加 `open` 属性（默认展开），其他不加 | UX 一致 |
| **不要**写 checkbox / 📌 / 感悟 textarea | JS 会自己注入，你写会重复 |

卡片 class 枚举（只能用这五个）：`card-analysis` / `card-translation` / `card-example` / `card-theorem` / `card-formula`

`kind` 枚举（`.seg-original` 上的 `kind-<kind>` class）：`kind-paragraph` / `kind-theorem` / `kind-proof` / `kind-algorithm` / `kind-equation-block`

## 卡片生成规则（v4：按难度分级 + 翻译每段必出，详见 analysis-framework.md）

**先判段落难度，再决定卡片清单和深度**——v4 在 v3 基础上把 translation 升级为每段必出（默认折叠）。

| 难度 | 触发条件 | 卡片清单 |
|---|---|---|
| **低** | Intro / Related Work / Experiments / Conclusion / 过渡段 | `analysis`（4-6 句） + `translation`（默认折叠） |
| **中** | Definition / Remark / 辅助命题 / Algorithm | `analysis`（6-10 句） + `translation`（默认折叠）+ 按需 `example`/`formula` |
| **高** | **Theorem / Lemma / Main Proposition / Corollary** | `analysis` 10-20 句 + `translation` 必出 + `example` 必出带数值 + `theorem` 分两段（insight + walk-through）+ `formula` 关键公式必出 |
| **证明段** | `kind="proof"` | `analysis` 8-12 句点出证明结构 + `translation` 必出 + 关键变换 `formula` |

**v4 关键原则**：
- **Segment 按语义切**，不一段一 segment。允许多个自然段合并成一个 segment（详见 analysis-framework.md "Segment 按语义组合"）
- **`translation` 每段必出**，但**不加 `open` 属性**（默认折叠，点击展开）；只有 `card-analysis` 加 `open`
- **长公式用 `$$...$$` display 模式**，不要用 inline `$...$`（>60 字符 / 含 `\sum\prod\int` / 长下标 / 推导链 / cases / aligned 都算长）
- **双栏 PDF 按栏重排后再切段**，并做内容完整性检查（详见 paper-ingest.md）
- 不要怕卡片长。Theorem 段的右栏总长 2000-3500 字（中文）是合理的——这是精读的目的
- `example` 在高难度段是 **必出** 的，并且 **必带具体数值**
- `theorem` 卡片在高难度段必须**分两段**写：(1) 证明 insight 用什么核心工具；(2) 证明 walk-through 把证明的"思考路径"还原

## Codex 委派流程（`--codex`）

```bash
bash ~/.claude/skills/deep-reading/bin/run-codex.sh "<input>" [--out DIR] [--background]
```

脚本读 `CODEX_RUNNER.md` 作为 prompt（它完全自包含 v2 schema），Claude Code 本身不分析段落。

## 迭代加深（事后单段重写工作流）

第一次 `/deep-reading` 出的是粗稿——按难度分级，多数段落已经够深，但偶尔某段读完仍觉不够。**v3 标准用法是事后用自然语言告诉 Claude 加深特定段落**，不重跑全文。

### 触发模式

用户消息任一匹配，即视为单段加深请求：

- 中文关键词：`加深`、`展开`、`重写`、`深入`、`细化`、`扩展`
- 配合具体段标识：`s-NNN`、`Theorem X.Y`、`Lemma X.Y`、`Section X.Y` 等

### 典型请求和我的应对

| 用户怎么说 | Claude 的动作 |
|---|---|
| "把 s-030 的 theorem 卡片写深一点" | `Edit ~/papers/<slug>/index.html`，定位 `<section data-seg-id="s-030">` 内的 `<details class="card-theorem">` 的 `<div class="card-body">`，把内容重写成 insight + walk-through 两段 |
| "Theorem 3.9 加完整数值小例子" | 先用 `Grep` 在 `index.html` 里搜 "Theorem 3.9" 定位 segment，再 `Edit` 该段 `<details class="card-example">` 的 body（如果原来没有 example 卡片就在 `<div class="seg-cards">` 里追加一个） |
| "Section 3 所有定理按高难度重做" | `Grep` 找出 `seg-section` 含 "3." 且 `kind-theorem` 的所有段，逐个 `Edit` |
| "把所有 translation 卡片删了" | `Grep` 找出所有 `<details class="card-translation">` 的位置，逐个 `Edit` 删除 |
| "s-042 的证明再讲清楚一点" | `Edit` 该段 `<details class="card-analysis">` 和（如果有）`card-formula` 的 body |

### Edit 工具的精确目标

每个加深操作都是一次或几次 `Edit`，目标是 `index.html` 里的：

```
<section class="segment" data-seg-id="s-NNN">
  ...
  <div class="seg-cards">
    <details class="card-XXX" [open]>
      <summary>...</summary>
      <div class="card-body">←  这里的内容是要替换 / 扩展的</div>
    </details>
    ...
  </div>
</section>
```

定位不到时退到 `Grep` 找 `data-seg-id="s-NNN"` 的行号，再 `Read` 周围 30 行确认，然后 `Edit`。

### 跨论文通用

这个工作流对 `~/papers/` 下的**所有论文**都适用——不是某次的一次性补丁。每个 paper 的 `index.html` 结构一样，定位逻辑一样。用户可以读完 paper-A 加深 3 段、读完 paper-B 加深 5 段，操作方法完全相同。

### 不要做的事

- ❌ 不要为了加深一段而重跑整个 `/deep-reading`（除非用户明确要重做）
- ❌ 不要把加深结果写到一个新文件——直接 Edit 原 `index.html`
- ❌ 不要修改 `data-seg-id` 编号（会破坏 localStorage 里的感悟和高亮）
- ❌ 不要修改 `.seg-original` 内容（原文逐字保留这条硬约束加深时也适用）

## 调用示例

```
/deep-reading https://arxiv.org/abs/2310.12345
/deep-reading ~/Downloads/opf-socp.pdf --codex
/deep-reading https://arxiv.org/abs/2401.99999 --codex --background
```

## 按需加载的参考文件

- `references/analysis-framework.md` — Part 1 写作框架 + Part 2 卡片规则详解
- `references/theorem-patterns.md` — 跨领域定理 / 证明套路模板
- `references/paper-ingest.md` — arxiv HTML 抓取 + PDF 分页 + **附录证明 inline 规则**

## 质量检查清单（v4 输出前必做）

- [ ] 每段 `<section class="segment">` 有唯一 `data-seg-id`
- [ ] 每段 `.seg-original` 原文可对照论文 PDF 逐字一致（抽查 3 段）
- [ ] **每段都有 `card-translation` 卡片（v4 新增硬规则），但只有 `card-analysis` 加 `open`**
- [ ] Experiments / Conclusion 章节段仍只有 `card-analysis` + `card-translation`，不出 example/theorem/formula
- [ ] **长公式（>60 字符、含下标 / `\sum` 等）统一用 `$$...$$` display 模式，不用 inline**
- [ ] 含 "proof in appendix X" 的定理后面紧跟 `kind-proof` 段（抽查 1-2 个）
- [ ] Part 1 五节齐全，小例子用论文对应领域场景 + 具体数字
- [ ] 没写 checkbox / 感悟 textarea 等交互元素（交给 JS）
- [ ] 所有 LaTeX 在 `$...$` / `$$...$$` 里（没有 MathML 残留）
- [ ] 输出目录没有 `build.py` / `*.json` 数据文件（v2 不需要）
- [ ] **双栏 PDF 按 "左栏→右栏" 重排后切段，随机抽查 3 段检查完整性（v4 新增）**
- [ ] **内容完整性兜底：每个 Theorem/Lemma 都有对应 segment、附录不空、最后一段完整**
