# 分析框架：Part 1 写作框架 + Part 2 卡片生成规则

## ⚠️ 通用约束

右栏所有"用自己的话"的内容（analysis / translation / example / theorem / formula）都要**踩在原文上**：
- 看到论文里写 "We propose X to address Y"，卡片就说"作者用 X 解决 Y"，不要拔高成"这是革命性突破"
- 卡片里引用论文用词时加引号保留原词（如 "exact relaxation"、"regret bound"）
- 不编造论文没写的数字、结论、对比

---

## ⚠️ Segment 按语义组合（v4 核心规则）

**不要死板地一个自然段一个 segment**。正确做法：**按语义单元切分，允许多个自然段组合成一个 segment**。

### 为什么

论文的自然段切分常常是排版需要而非逻辑需要：一个"引入新概念"的语义块可能被作者在两三个自然段里写；一个定理陈述可能和它的 explanatory prose 分属两段但思想连贯；一段论证链可能被句号切成三段但推理是单体的。如果机械地每段一个 segment、每段一套卡片，会出现：

- 同一个思路被拆成多张小卡片，读者要跨段才能拼出完整理解
- 每段都要写一个"段落分析"卡片，但其中两段的 analysis 几乎重复
- 翻译卡片碎成小块，读起来断裂

### 合并准则

**可以合并**（作为一个 segment）：
- 连续几段都在讲同一个概念的不同侧面（例如"先说定义、再说几何直觉、再说边界行为"的三段）
- 一个定理陈述 + 紧跟的一段 explanatory remark
- 一段证明的 step + 紧跟一段注释该 step 的 why
- 连续几段展开一个论证链（"First, ... Second, ... Finally, ..."）

**不要合并**：
- 跨越 section / subsection 边界
- 跨越章节类型（如 Method 段不能合并 Experiments 段）
- 定理陈述 + 完整的 Proof 块（这两者仍按 `kind-theorem` + `kind-proof` 分开，方便 inline 附录证明逻辑）
- 两段讨论的是完全不同的命题或概念

### 操作上

合并后的 `<div class="seg-original">` 内部**保留原文的自然段结构**（段之间空一行，不要合并成单段），这是原文保真的硬约束——Segment 的"合并"指的是在**卡片层**把这几段看作一个整体来分析，而不是把自然段粘连起来。

范例：
```html
<section class="segment" data-seg-id="s-012">
  <div class="seg-original kind-paragraph">We now introduce the notion of a good tuple. First, ...

  Second, ...

  Finally, ...</div>
  <div class="seg-cards">
    <!-- 一张 analysis 卡片分析这三段是如何递进定义同一个概念的 -->
    <!-- 一张 translation 卡片把三段整体翻译 -->
  </div>
</section>
```

---

## Part 1 写作框架（五节，单栏连贯叙述）

Part 1 是**整篇论文的鸟瞰图**。单栏 HTML，每节用 `<h2>` 标题分隔，正文直接写段落，**不套折叠卡片**。

### 1. 要解决的问题

- 原始的**实际痛点**：在哪个场景、谁在用、为什么现状不好用？
- 为什么现有方法**不够**？指出已有 baseline 的瓶颈（精度、速度、假设过强、可扩展性差……）
- 一两句话，避免流水账背景介绍

**领域示例**：
- OR / 电力：AC OPF 非凸 NP-hard，交易量上去后现有解法 timeout
- ML：大模型预训练 data-scaling 停滞，需要更样本高效的训练方法
- AI agent：长链路工具调用易累积错误，现有 ReAct prompt 鲁棒性不足
- 经济学：传统 VCG 在组合拍卖中计算不可行，需要近似机制

### 2. 核心思想 & 解决方法

- 用**一句话**提炼 insight（"作者的关键洞察是 X"）
- 然后展开方法的**主要组件**：输入是什么、经过哪些步骤、输出是什么
- 标清楚哪个组件是 novel 的、哪个是沿用的

**领域示例**：
- OR：把 AC 潮流方程的非凸部分换成 SOCP，证明辐射网络下松弛精确
- ML：在 transformer 里加 mixture-of-experts routing，少激活多参数
- AI agent：引入 critic 子 agent 在工具调用前做可行性检查
- 经济学：用 LP 近似 VCG，给出 1/k 近似比保证

### 3. 主要难点

- 方法**实现 / 证明 / 计算**上的卡点是什么？
- 作者怎么绕过的？如果没绕过，留作 future work 了吗？

**领域示例**：
- OR：松弛精确性在 mesh 网络可能不成立 → 作者给出拓扑条件
- ML：MoE routing 负载不均 → 加辅助 loss 平衡
- AI agent：critic 本身也会错 → 加投票机制 + 置信度阈值
- 经济学：近似比证明需要 dual fitting 技巧

### 4. 小例子

**最关键的一节**。用最小化场景把方法**从输入到输出走一遍**，让读者一眼看懂。

按论文领域选场景：
- **OR / 电力**：3 节点辐射网络 / 2 变量 LP / 单时段 OPF / 3 机组经济调度
- **ML / 统计学习**：10 维二分类 / 两层 MLP / 单 batch SGD 一步 / 100 样本线性回归
- **AI agent**：2 工具（search + calculate）× 3 步对话 / 单次 ReAct 循环 / 最小多轮规划
- **RL**：4 状态 MDP / 两臂老虎机 / 单 episode Q 学习
- **经济学 / 市场 / 机制**：2 买家 2 卖家拍卖 / 双寡头博弈 / 一天双结算电力市场

要求：
- 给**具体数值**（不要说"一个图"，要说"3 节点、发电上限 [100, 80, 50]"）
- 走**完整流程**（输入→中间结果→输出，不跳步）
- 展示**为什么这个方法比 baseline 好**（给对比数据）

### 5. 实验亮点

- 相对 **baseline** 提升了什么指标（具体数字：+5.2%、×3 速度、省 40% 参数）
- 在**什么规模**下可行（N=1000、8 张 A100 跑 3 天）
- 哪些 case **失败**或者作者诚实承认的局限

不要罗列所有实验，挑**2-3 个最 signatu re的**。

---

## Part 2 卡片生成规则

每个 segment 的 `cards` 对象有五个字段。**决定每段生成哪些卡片 + 每张卡片写多深**是精读质量的核心。

## 难度分级（v3 核心规则）

**先判定段落难度，再决定卡片清单和深度**。这取代了 v2 的"1-3 句话"上限——精读的目的是把难点讲透，不能用人为的简洁约束扼杀。

### 难度判定

| 难度 | 触发条件 |
|---|---|
| **低** | Introduction 背景段、Related Work、Conclusion / Discussion / Future Work、纯过渡段、Experiments 章节内的所有段（沿用 v2 章节级简化） |
| **中** | Definition、Remark、辅助 Proposition、Algorithm 伪代码（实验章节外）、关键引述句 |
| **高** | Theorem、Lemma、Main Proposition、Corollary、关键 Claim、Method 章节的核心命题段、含跳步推导的段 |
| **证明段** | `kind="proof"`，inline 自附录或正文的证明 |

判定优先级：含 `Theorem/Lemma/Proposition/Corollary/Claim` 关键字 → 高；否则按 section 章节类型 + 内容类型综合判断。

### 各难度卡片清单 + 深度要求（v4 调整：translation 改为每段必出）

#### 低难度

- `analysis`：**4-6 句**（v4 从 2-4 句上调），点明这段在论文里的作用 + 一个 takeaway + 一个 connection（与前后段的衔接）
- `translation`：**必出**（v4 新规则，全 skill 所有段每段都要翻译，只是默认折叠）
- 其他卡片省略

#### 中难度

- `analysis`：**6-10 句**（v4 从 4-8 句上调），扩展为"作用 + 关键概念解释 + 与上下文的关系 + 潜在坑点"
- `translation`：**必出**（v4 新规则）
- `example`：按需（引入抽象符号或概念时出）
- `formula`：按需（含关键公式时出）
- `theorem`：通常省略

#### 高难度（关键段落，必须深入）

- `analysis`：**10-20 句**（v4 从 8-15 句上调），必须涵盖：
  1. 这段在论文整体逻辑中的位置（main result? 中间引理? 与前后段如何衔接?）
  2. 作者为什么这样设计（不是"作者证了 X"，而是"为什么这条命题这样陈述、为什么这些条件，去掉哪个就垮"）
  3. 假设的严苛度（哪些 critical、哪些只是技术性）
  4. 下游怎么用（后面哪个章节 / 算法依赖这段）
  5. 一句反事实："如果不这样会怎样"
- `translation`：**必出**（默认折叠，用户需要时展开）
- `example`：**必出**，**必带具体数值**（不能说"考虑一个简单情形"，要说"取 $d=2,Q(0,0)=1,Q(0,1)=2,...$"）
- `theorem`（仅当含 Theorem/Lemma/Prop/Cor/Claim 时）：**分两段**写：
  1. **证明 insight**：核心数学工具是什么？构造了什么关键对象？凭什么这个构造能成？
  2. **证明 walk-through**：按原证明结构 step-by-step 复述思路，每一步解释"为什么这样跳"——不是抄证明，是把证明的"思考路径"用中文还原
- `formula`：含关键推导公式时必出，逐项解释 LHS/RHS、关键变换、用了什么不等式或定义

#### 证明段 (`kind="proof"`)

- `analysis`：**8-12 句**（v4 从 5-10 句上调），点出证明的整体结构（反证 / 归纳 / 构造 / 不动点 / 等）+ 关键 trick + 证明的 robustness（哪一步最容易出错 / 假设被放松时会怎样）
- `translation`：**必出**（证明文字往往省略很多步骤，翻译能帮读者看清逻辑）
- `example`：证明用了精妙的构造时，举例子展示该构造的几何意义
- `theorem`：省略（证明段本身就是证明）
- `formula`：关键变换必出（"这一步用了 X 不等式"、"这里把 $y_i=0$ 情形通过对称变换转成 $y_i=1$ 情形"）

### 卡片深度的 token 直觉

不要怕卡片长。一段 Theorem 9 的右栏总长 1500-2500 字（中文）是合理的：
- analysis ~400 字
- translation ~200 字（论文原文嵌套从句翻译）
- example ~400 字（带数值的端到端走例子）
- theorem ~600-1000 字（insight 段 + walk-through 段）
- formula ~300-500 字（公式逐项拆）

50 段论文里如果有 10 段是高难度，总产出 200-400KB——在 HTML + KaTeX 渲染下完全没问题。

### `analysis`（必出，默认展开）

**每段都要有**。回答：
- 这段在论文里**起什么作用**？（铺垫 / 方法正文 / 定理 / 证明步骤 / 实验结果 / 讨论局限）
- 作者想让读者**带走什么洞察**？

**不是**翻译、**不是**摘要、**不是**段落首句复读。

**长度按难度分级决定**（见上方表），不再有固定上限。

**示例**（低难度段）：
- 原文（Introduction 第 2 段）："However, most existing methods rely on the assumption of convexity, which does not hold in practice for AC-OPF..."
- analysis：`"这段是 motivation 的关键转折——作者点出'凸性假设'是现有方法的共同软肋，后文的 SOCP 松弛正是要绕开这个假设。"`

### `translation`（v4：每段必出，默认折叠）

**v4 规则变化**：翻译卡片从"按需"改为"**每个 segment 必出**"。原因：用户想要"每一段都有准确的翻译，只是不自动展开"——阅读时不打扰，需要时一键展开。

**翻译要求**：
- 完整、准确、**不漏句子**；不要意译成中文习惯结构；不要总结或缩减
- 一段原文 = 一段翻译，原文几句，译文也要几句
- 术语第一次出现时保留英文：`"二阶锥松弛 (second-order cone relaxation, SOCP)"`
- 公式保留原样不翻译，只翻译公式周围的文字
- 即使是短句（"We use the Adam optimizer with learning rate 1e-3."）也要翻译——翻译卡片是默认折叠的，不会打扰不需要的读者

**`<details>` 属性**：`card-translation` **不加 `open` 属性**（默认折叠），只有 `card-analysis` 是 open 的。

### `example`（按需）

**何时生成**：
- 段落**推导跳步**（"By Lemma 3, we have..." 但 Lemma 3 应用不显然）
- **引入抽象符号**（第一次看到 $\mathcal{M}$、$\Pi^*$ 之类）
- **难以直觉理解**的概念（如"exact relaxation"、"no-regret learning"）

**何时 null**：
- 段落本身就在讲例子
- 直白的过渡段
- 仅做文献综述

example 要求：
- 用 Part 1 同款领域场景（保持一致性，让读者复用心智模型）
- 给**具体数值**带入
- 展示"如果这段话的方法成立，会得到什么结果；如果不成立，会错在哪"

### `theorem`（按需）

**何时生成**：段落含 `Theorem` / `Lemma` / `Proposition` / `Corollary` / `Claim`。

**内容**（按 `references/theorem-patterns.md` 的套路）：
- **证明思路**（不是抄证明）：本质是利用什么数学工具？构造了什么对象？为什么这样构造有用？
- **定理在全文中的地位**：是 main result 还是中间引理？下游用在哪？
- **假设的严苛度**：哪些假设是 critical 的、去掉就垮？哪些只是技术性放宽？

**示例**：
- 原文定理："Let G be radial. Then the SOCP relaxation of (1) is exact."
- theorem 卡片：`"这是全文最关键的 main result——SOCP 松弛精确性的充分条件。证明思路：取任意原问题最优解，构造对应 SOCP 变量，利用辐射网络潮流方程的单向性证明 SOCP 约束自动取等。关键依赖'辐射'这一拓扑假设——证明里用到 'tree 上流向唯一'，去掉假设整个论证垮掉。作为 method 章节结尾，后面的算法章节直接调用这个定理。"`

### `formula`（按需）

**何时生成**：段落含核心推导公式（≥2 个符号 + 非平凡等式）。

**何时 null**：

- 只是符号定义（`Let $x \in \mathbb{R}^n$`）
- 仅是目标函数复制（除非这是论文 novel 的）

**内容**：

- 逐项解释 LHS / RHS / 每个符号含义
- 关键步骤为何成立（上一行到这一行用了什么不等式、什么定义）
- 公式的 intuition（"这里用了 Jensen 把 E[f(X)] 换成 f(E[X]) 的下界"）

---

## ⚠️ 长公式排版规则（v4 新增）

**长公式（含下方任一特征）必须使用 display mode `$$...$$` 而非 inline `$...$`**：

- 公式字符数 > 60（LaTeX 源码）
- 含 `\sum` / `\prod` / `\int` / `\lim` 且带显式上下限
- 含大型括号（`\left(`/`\right)` 包围多行结构）
- 含**长下标**（如 `\mathbf{1}_{\hat\sigma^{-1}(x_i)+\epsilon\geq 0=y_i}`）——长下标在 inline 模式下字体被挤压，display 模式下才正常
- 含多个等号/不等号形成推导链（`A = B = C \le D`）
- 矩阵、分段函数（`\begin{cases}`）、对齐多行（`\begin{aligned}`）

**正确用法**：

```latex
由 $f(0) = 0$ 且 $f$ 连续，则存在 $\epsilon \in (0, C)$ 使得：

$$\mathbb{E}_{\epsilon\sim\sigma}\big[f(|\hat\sigma^{-1}(x_i) + \epsilon|)\,\mathbf{1}_{\hat\sigma^{-1}(x_i)+\epsilon\ge 0}\big]
= x_i y_i + (1-x_i)(1-y_i).$$
```

**推导链拆 align**：超过 80 字符的推导链必须按等号拆行：

```latex
$$\begin{aligned}
\mathbb{E}_{\epsilon\sim\sigma}\big[f(|\hat\sigma^{-1}(x_i)+\epsilon|)\,\mathbf{1}_{\cdot=y_i}\big]
&= \mathbb{E}_{\epsilon\sim\sigma}\big[f(\hat\sigma^{-1}(x_i)+\epsilon)\big] \\
&= x_i \\
&= x_i y_i + (1-x_i)(1-y_i)
\end{aligned}$$
```

**原文保真的边界**：论文源 LaTeX 里 inline 的公式**不要**擅自改为 display（那会破坏"逐字保留"）。这条规则只适用于：

1. 从 PDF 读进来、没有原始 LaTeX 源码、你是在重建公式语法时——选 display
2. 卡片正文里**你自己写**的公式（translation / analysis / theorem / formula 卡片里）——所有长公式都用 display
3. 原文里的 display 公式（`$$...$$` 或论文 equation 环境）——本来就是 display，保持

前端 CSS 会对 `.katex-display` 加 `overflow-x: auto`，极端情况下 display 公式仍超宽的可横向滚动。

---

## 章节级强制简化规则（v2）

按段落所属章节（`section` 字段）的关键词归类，**严格限定该段允许的卡片集合**。这是硬规则，不是建议。

| 章节类型 | 关键词（任一匹配即归类） | 允许的卡片 |
|---|---|---|
| Introduction / Motivation 背景段 | "Introduction", "Motivation" | `analysis` only |
| Related Work 文献罗列 | "Related Work", "Prior Work", "Literature Review" | `analysis` only |
| **Experiments / 实验章节** | "Experiments", "Numerical Results", "Preliminary Result", "Empirical Evaluation", "Ablation", "Benchmarks" | **`analysis` only** |
| **Conclusion / 结论 / 讨论** | "Conclusion", "Discussion", "Concluding Remarks", "Future Work" | **`analysis` only** |
| Method / Theory / 含定理的章节 | "Method", "Approach", "Main Results", "Theory", "Analysis", "Model" | 全套卡片按需 |
| Proof sketches / 推导段 | "Proof of", "Derivation" | `analysis` + `formula`（`theorem` 可选） |

### 为什么 Experiments 和 Conclusion 只出 `analysis`

- **Experiments 段内容偏描述性**（数据集、超参、数字对比），翻译成中文价值低
- **定理 / 公式卡片对实验段不适用**（实验段通常不含定理或核心推导）
- **读者主要想知道"这个实验说明了什么"——这正是 `analysis` 的职责**
- Conclusion 同理：读者想要"作者自己对贡献的总结"的中文理解，而不是逐字翻译

### 判断优先级

1. 先按 `section` 字段关键词归类 → 决定"允许的卡片集合"
2. 在该集合内，再按段落内容的具体需求（有无术语、有无定理、有无公式）决定实际出哪些
3. **即使段落本身看起来很复杂（如 Experiments 章里出现了一个公式），也不越过章节限制出 `formula` 卡片**——该出 `analysis` 就好，卡片在 analysis 里一句话带过

### 特殊情况

**Algorithm 伪代码段**（`kind-algorithm`）：
- 如果在 Method 章节 → `analysis` + `example`（走一遍）
- 如果在 Experiments 章节 → 只 `analysis`

**含核心定理的 Method / Theory 章节** → analysis + translation + theorem（小例子加不加看跳步情况）。

**含关键推导的 Proof Sketch** → analysis + formula（theorem 可选），translation 慎加免得喧宾夺主。
