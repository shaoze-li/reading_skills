# 论文抓取与切段

## ⚠️ 原文保真约束（头等大事）

每个 `<div class="seg-original">` 里的文本必须是从论文里**逐字复制**的英文原文。

具体禁止项：
- 禁止把 "This paper studies ..." 改成 "The authors study ..." 之类的同义改写
- 禁止合并相邻段落
- 禁止删除"冗长"从句
- 禁止跳过脚注引用（`[3,4]` 之类保留）
- 禁止把 inline 公式的 LaTeX 源码改成"equation (1)"

允许的处理：
- 把 ar5iv / HTML 里的 `<math>` / MathML **转换为 LaTeX 源码**（KaTeX 只认 LaTeX）
- 段尾多余的 `\n` 归一为一个空格
- 合并同一自然段内被 HTML 换行切开的片段

---

## 输入类型 1：arxiv URL

### 优先级顺序

1. **`https://arxiv.org/html/<id>`**（ar5iv 渲染 HTML）
   - 公式完整、结构清晰、段落和定理分界明显
   - 用 `WebFetch` 抓取，prompt 要求"返回原始 HTML 保留公式 LaTeX"

2. **`https://arxiv.org/abs/<id>`**（摘要页）
   - 用来提取标题、作者、摘要
   - 里面有指向 PDF 的链接

3. **`https://arxiv.org/pdf/<id>`**（PDF 回退）
   - 下载到本地再用 `Read` 工具读
   - 公式会退化成符号（`∇`, `α` 等），数学可读性下降
   - 只在 HTML 版本 404 时用

### arxiv ID 提取

正则：`arxiv\.org/(?:abs|pdf|html)/([0-9]{4}\.[0-9]{4,5})(?:v[0-9]+)?`

slug = `arxiv-<id>`（点号替换为下划线），例如 `arxiv-2310_12345`。

### MathML → LaTeX 转换

ar5iv HTML 里公式经常是：
```html
<math><mrow><mi>x</mi><mo>+</mo><mi>y</mi></mrow></math>
```

需要**手动**在 `original` 里写成 `$x + y$`。对复杂公式，ar5iv 通常同时提供 `alttext` 属性：
```html
<math alttext="\nabla f(x) = 0">...</math>
```
**优先取 `alttext` 作为 LaTeX 源码**，没有再手工转。

---

## 输入类型 2：本地 PDF

用 `Read` 工具直读（Claude Code 原生支持 PDF）。

### 分页策略

- ≤20 页：`Read(file_path=..., pages="1-20")` 一次读完
- 20-40 页：拆成 `pages="1-20"` + `pages="21-40"` 两次读
- 更大：按 20 页窗口滑动读完，**记得拼接时去重章节头**

### PDF 常见问题

- **公式渲染退化**：PDF 里公式是图像 / 特殊字体，Read 出来可能是 `∑`、`α` 这种 Unicode 符号而不是 LaTeX。
  - 处理：identify 公式后**尽量手动转成 LaTeX** 放进 `original`
  - 如果数学符号太多转不过来，至少用 `$ ... $` 包起来让 KaTeX 尝试渲染
- **引用 / 脚注**：保留（不要嫌脚注碍事删掉）

### ⚠️ 双栏 PDF 处理（v4 强化规则）

**双栏 PDF 是 OR / 电力 / 经济学会议论文的常见格式，Read 工具会按视觉顺序读，容易把左右栏同一行的内容错误拼接**。

**正确做法**：

1. **第一次 Read 时即识别**：看前几页的 page 输出，如果出现明显不连贯的句子（"The method **and the dataset contains 10k samples** performs well"——这是左栏一行和右栏一行被拼在一起），判定为双栏
2. **判定双栏后，按以下流程处理**：
   - **a.** 按 20 页窗口读完整份 PDF，先不处理切段
   - **b.** 对每页的输出，手工识别左栏结束的位置（通常是明显的段落中断 + 下一句话接不上）
   - **c.** 按"先左栏、再右栏"的逻辑重排文字：把每页的左栏内容全部收集，再拼上右栏内容
   - **d.** 重排后再做切段
3. **切段时的完整性检查**（v4 硬规则）：
   - 切完所有段后，抽查 3 个随机 segment：回到 PDF 定位该段起始句，确认**到下一段起始句之间的所有内容都在 `.seg-original`**——不能有句子或公式被漏掉
   - 抽查至少 1 个定理段：定理陈述完整（从 "Theorem X.Y." 到 "□" 或下一段开头），不能因换栏而截断
   - 抽查 1 个含 display 公式的段：公式完整，LaTeX 源码没有因换栏被切成两半
4. **不要放过疑似不连贯**：如果读到 "we consider the following **assumption**" 但下一句完全跳到另一个话题——回头检查是否是双栏切换处漏读了。**宁可多读一遍 PDF，也不要交付不完整的原文**。

### 内容完整性兜底检查

无论单栏还是双栏 PDF，输出 HTML **前必做**以下完整性检查：

- [ ] 每个 `section` 字段出现的章节编号（`1.`, `2.1`, `3.2` 等）在 PDF 目录里都有对应——没有"跳号"
- [ ] PDF 里每个 `Theorem X.Y` / `Lemma X.Y` / `Proposition X.Y` 都在 HTML 里有对应 segment（grep 验证）
- [ ] 附录章节不空（常见 bug：只读了主正文，附录被忽略）
- [ ] 最后一段不是半截——PDF 最后一段话的最后一句必须出现在最后一个 segment 里

**如果任何一项不满足，不要交付，回去补读**。

---

## 切段规则

切段是**先对内容分类再切**，不是逐段扫描机械切。

### 段类型 `kind` 字段

- `paragraph`：普通正文段
- `theorem`：Theorem / Lemma / Proposition / Corollary / Claim 的完整陈述
- `proof`：Proof 块（从 `Proof.` 到 QED 标志 `□` / `∎`）
- `algorithm`：Algorithm 伪代码块
- `equation-block`：独占一行的关键推导公式块（display math）

### 切分粒度（v4：按语义切，允许多段合并）

**v4 核心变化**：不再机械地"每自然段一个 segment"。按**语义完整性**切，允许几个连续自然段合并为一个 segment（详见 `analysis-framework.md` 的"Segment 按语义组合"节）。

**合并准则**：
- 可以合并：连续讨论同一概念的多段、定理陈述 + 紧跟的 explanatory remark、一段证明 step + 紧跟的 why、论证链的 "First/Second/Finally" 三段
- 不要合并：跨 section、跨章节类型、定理 + 完整 Proof 块（这两类仍分 `kind-theorem` + `kind-proof`）

**合并后的 `.seg-original` 内部**：保留原文的自然段结构（段之间空行），不要粘连成单段——"合并"指卡片层把这几段整体分析，不是改写原文。

**强制独立成段（不可合并）**：
- **定理陈述单独成段**（即使论文里和前文挤在一起）
- **证明块单独成段**（如果很长 >300 词，可以按证明内部的小节切，但每小节必须以完整论证单元为界——不要切断推导）
- **算法伪代码单独成段**（`kind="algorithm"`，整块算法作为 `original`）
- **独立 Display 公式块**：如果是独立推导块（"Combining the above, we get..."），独立成段 `equation-block`；如果前后有解释性文字，公式粘到前一段

**合并示例（v4 鼓励）**：

```
论文原文（三个自然段）：
[段1] Let us introduce the key notion used in this paper. A tuple (f, σ, σ̂) is called ...
[段2] This definition has three parts. First, ...
[段3] It is instructive to see why each condition is needed. For (1), ...

→ 合并为一个 segment，kind=paragraph，卡片统一分析"good tuple"的三段定义如何拼起来
```

**不合并示例**：

```
论文原文：
[段1] Theorem 3.9. Let (f, σ, σ̂) be a good tuple. Then ...  → segment A, kind=theorem
[段2] Proof. See Appendix D.2. → 触发附录 inline，拉出 Appendix D.2 的证明 → segment B, kind=proof
[段3] Remark. The assumption σ = σ̂ is tight because ... → segment C, kind=paragraph
```

### 章节归属 `section` 字段

每段都要标 `section`，用论文里的**原始章节编号 + 标题**：
- `"1. Introduction"`
- `"2.1 Problem Formulation"`
- `"3. Main Results"`
- `"A. Appendix: Proof of Theorem 2"`

---

## 附录证明 Inline 规则（v2 核心）

很多论文把定理放在主正文，证明放到附录（"Proof. See Appendix X." / "Proof is deferred to Appendix X."）。读者精读时来回翻附录很痛苦——本 skill 主动把**附录证明拉回定理段后面就近呈现**。

### 规则

1. **遇到 Theorem / Lemma / Proposition / Corollary 段**，作为一个 segment（`kind-theorem`）
2. **紧跟着追加一个 `kind-proof` 段**：
   - 如果论文正文里 Proof 块本身完整（常见）→ 直接用正文里的证明原文
   - 如果正文只说 "See Appendix X"（常见于 ML/OR 短文）→ 去附录定位该定理的证明，**原文 verbatim 复制回来**放进这个 proof segment
   - 如果附录证明本身引用了其它 appendix lemma / 技术引理的证明 → **不递归下钻**（只拉一层，避免爆炸）
3. 这个被 inline 的 proof segment 的 `section` 字段**标注来源**：
   - 格式：`"<主正文定理所在章节> (proof inlined from Appendix <X>)"`
   - 例如：`"3.1 Main Results (proof inlined from Appendix D.2)"`
   - 读者一眼能知道证明原出处，方便对照论文原文
4. **被 inline 的证明，在其原附录位置不再重复为独立 segment**——避免内容重复
5. 附录里纯 supplementary 的定理 / 引理（主正文没引用的），按原顺序照常切段，不做 inline 调整

### 识别 "proof deferred to appendix" 的关键词

- "Proof. See Appendix X."
- "Proof is deferred to Appendix X."
- "The proof is given in Appendix X."
- "(Proof in Appendix X.)"
- "We defer the proof to Appendix X."
- "See Appendix X for a proof."

遇到以上任一表达，都触发 inline 流程。

### 示例

论文主正文：

```
Theorem 3.9. Let (f, σ, σ̂) be a good tuple. Then V is a gradientable stochastic evaluation function.

Proof. See Appendix D.2.
```

附录 D.2：

```
D.2. Proof of Theorem 3.9
Proof. For any x ∈ (0,1)^d, any q ∈ R, ... [整段证明]
```

Inline 后 Part 2 的段落顺序：

- `s-042`：Theorem 3.9 陈述（kind-theorem，section="3.1 Easy Stochastic Gradient"）
- `s-043`：Theorem 3.9 的证明（kind-proof，section="3.1 Easy Stochastic Gradient (proof inlined from Appendix D.2)"，original 是从附录 D.2 复制的 verbatim 证明文本）

然后附录 D.2 在切段时 **跳过** 这段证明（已 inline），直接继续后续未被 inline 的内容。

### Quality Check

输出前抽查：

- 主正文至少 1-2 个含定理的段，后面紧跟着 `kind-proof` 段（proof 段的 `.seg-section` 包含 "proof inlined from"）
- 附录里已 inline 的 proof 确认**没有**重复出现为独立 segment

---

## slug 生成规则

```
arxiv URL    → "arxiv-<id-with-underscores>"      例：arxiv-2310_12345
本地 PDF     → PDF 文件名去扩展名 → kebab-case    例：opf-socp-relaxation-2020
```

PDF 命名转 kebab-case：
- 大写转小写
- 空格 / 下划线 → 连字符
- 去除非 ASCII 字符
- 多个连续连字符合并成一个

---

## 产物目录结构

```
~/papers/<slug>/
├── index.html        # 主产物
├── styles.css        # 从 assets/ 拷贝
├── interactive.js    # 从 assets/ 拷贝
├── meta.json         # 元信息
└── (codex.log)       # 仅 --codex --background 模式
```

`meta.json` 字段：
```json
{
  "title": "论文标题（英文原文）",
  "authors": ["Author One", "Author Two"],
  "source": "https://arxiv.org/abs/2310.12345",
  "slug": "arxiv-2310_12345",
  "generated_at": "2026-04-23T14:22:11+08:00",
  "backend": "claude",
  "segment_count": 87
}
```
