# 跨领域定理 / 证明套路

按"证明背后的逻辑通常是什么"组织。Claude 遇到同类定理时套这里的模板句生成 `theorem` 卡片——不抄证明，而是**提炼思路**。

## 通用模板句

遇到任何定理，先从这 4 个角度看：

1. **定理要证什么 claim**：存在性 / 唯一性 / 等价性 / 上界 / 下界 / 收敛
2. **核心数学工具**：不动点 / Jensen / 对偶 / 构造 / 归纳 / 鞅 / 不动点迭代 / 映射
3. **关键假设**：哪些假设去掉就垮？哪些只是技术性？
4. **定理在全文中的位置**：main result 还是中间引理？下游谁调用？

---

## 优化 / OR / 电力

### 凸性 / 凹性证明
- **套路**：二阶条件（Hessian 半正定）/ Jensen 不等式 / 凸函数复合保持规则（`g ∘ f` 在 `f` 凸、`g` 凸且非降时凸）
- **模板句**："证明本质是验证 Hessian 半正定，或用已知凸函数的保凸运算（复合、极大、仿射变换）组合出来。"

### KKT 最优性
- **套路**：原-对偶结构 + 互补松弛（`λ_i · g_i(x*) = 0`）+ Slater / LICQ 规范
- **模板句**："证明 KKT 既是必要又是充分的关键是 constraint qualification（Slater / LICQ），并利用凸性把 KKT 从必要升级成充分。"

### 对偶界 / 强对偶
- **套路**：弱对偶（`sup d ≤ inf p`）来自交换 inf/sup 的一般不等式；强对偶需要 Slater 条件（严格可行点）
- **模板句**："弱对偶是交换 inf/sup 的自然结果，强对偶需要'对偶间隙为零'的几何条件（Slater / 凸性）。"

### 松弛精确性（SOCP / SDP）
- **套路**：构造原问题最优解 → 证明它自动满足松弛取等 → 反推松弛不引入额外可行解
- **模板句**："证明精确性的核心是展示'松弛可行域里除了原始可行解，没有更好的东西'——通常靠结构假设（如辐射网络、秩一矩阵）。"

### 收敛性（一阶方法）
- **套路**：下降引理（`f(x_{k+1}) ≤ f(x_k) - α · ||∇f||²`）+ 强凸 / 光滑常数给出 rate
- **模板句**："收敛证明基本结构是'每一步单调下降 + 总下降量有界'，L-smoothness 给步长、μ-strong-convexity 给线性 rate。"

### LP 松弛 / 整数间隙
- **套路**：切平面 / 舍入分析 / 原-对偶
- **模板句**："整数间隙的上界通常用 LP 松弛 + 舍入算法（随机或确定性）给出构造性证明。"

---

## 机器学习 / 统计学习

### 泛化界
- **套路**：Rademacher 复杂度 / VC 维 / PAC-Bayes / algorithmic stability
- **模板句**："泛化界的核心是把'训练误差和测试误差的差'dominated by 假设类复杂度 ×（样本数 n 的多项式倒数）；证明通常靠 symmetrization trick + 集中不等式。"

### 集中不等式
- **套路**：
  - Hoeffding：独立有界随机变量
  - Bernstein：加入方差信息，tight 一些
  - McDiarmid：bounded difference
  - 矩阵 Chernoff：SPD 矩阵
- **模板句**："证明随机量 X 集中在期望的思路是 Chernoff bound：选一个 λ 使 `P(X - EX > t) ≤ E[e^{λ(X-EX)}] / e^{λt}`，然后优化 λ。"

### 优化收敛（SGD / Adam / mirror descent）
- **套路**：强凸 + L-smooth → 线性 rate；凸 + L-smooth → O(1/k)；非凸 → O(1/√k) 到驻点
- **模板句**："SGD 非凸收敛到驻点的证明本质是 `E[||∇f(x_k)||²] ≤ O(1/√k)`，靠方差有界 + 步长衰减平衡。"

### 神经网络理论
- **套路**：
  - NTK：无限宽下训练动力学 = kernel 回归
  - mean-field：参数布朗运动 → PDE 极限
  - 过参数化：local geometry 变凸
- **模板句**："过参数化网络收敛证明的魔法是'参数几乎不动'——权重初始值支配训练动力学，梯度下降局部近似线性。"

### 方差缩减（SVRG / SAGA）
- **套路**：用历史梯度构造无偏方差更小的估计
- **模板句**："方差缩减用'锚点梯度 + 当前样本梯度差'，期望仍是全梯度但方差随锚点更新频率衰减。"

---

## 强化学习 / AI agent

### 价值 / 策略迭代收敛
- **套路**：Bellman 算子是 γ-压缩映射（contraction）→ Banach 不动点唯一且迭代收敛
- **模板句**："核心是 Bellman 算子 T 满足 `||T V - T V'||_∞ ≤ γ ||V - V'||_∞`，γ < 1 保证每次迭代距离不动点缩小 γ 倍。"

### Regret 界（UCB / Thompson Sampling / EXP3）
- **套路**：
  - UCB：乐观估计 + 置信区间放缩
  - Thompson：贝叶斯后验采样 + 信息论
  - EXP3 / OCO：镜像下降 + regret 分解
- **模板句**："regret 证明标准分解是 `Regret = Σ (次优臂被选次数) × (gap)`，UCB 证每臂被选次数 ≤ O(log T / gap²)。"

### 样本复杂度
- **套路**：simulation lemma / performance difference lemma
- **模板句**："样本复杂度界把'策略间的价值差'展开成'访问分布差 + 回报差'，然后对每一项用集中不等式。"

### 多智能体均衡
- **套路**：
  - Nash 存在性：Kakutani 不动点（best-response 映射上半连续 + 凸）
  - no-regret 收敛到 CCE：每个 agent 跑 no-regret → 经验分布是 CCE
- **模板句**："no-regret 收敛到 CCE 的证明极其干净：regret 定义 + 简单代数即得经验联合策略的 expected deviation gain ≤ O(regret/T) → 0。"

---

## 博弈论 / 经济学 / 机制设计 / 市场

### 均衡存在
- **套路**：Kakutani / Brouwer / Tarski 不动点
- **模板句**："均衡存在性证明是不动点定理的标准应用——构造 best-response 对应，验证上半连续 + 凸值 + 紧致凸集 → Kakutani 给出不动点 = 均衡。"

### 激励相容 / 真实性（DSIC）
- **套路**：Myerson lemma（单参数 Bayesian）/ VCG（社会福利最大化 + 外部性支付）/ 单调分配 + 积分支付
- **模板句**："DSIC 的刻画：分配规则**单调**（报价越高越容易赢）+ 支付规则是分配规则的积分（critical value pricing）。"

### 收入等价
- **套路**：envelope theorem + 单调 + 边界条件
- **模板句**："所有给出同一分配规则 & 给最低类型零效用的机制，收入期望相同——因为 bidder 的 interim utility 由分配规则完全决定。"

### 市场均衡 / 福利定理
- **套路**：第一福利定理（均衡 → Pareto 最优）：矛盾法 + 本地非饱和；第二福利定理（Pareto → 均衡 via 转移）：凸分离定理
- **模板句**："均衡是 Pareto 最优的证明是反证 + 本地非饱和；反向需要凸性（Hahn-Banach 支撑超平面分离 Pareto 改进集与下等集）。"

### 无悔学习收敛到均衡
- **套路**：每个 agent 跑 no-regret 算法 → 经验分布收敛到 CCE；零和博弈中收敛到 Nash
- **模板句**："把重复博弈看成每个 player 的 online learning 问题，no-regret 保证长期平均 ≥ best fixed strategy，反过来用在博弈上得到近似均衡。"

### Price of Anarchy (PoA)
- **套路**：smoothness framework（`(λ, μ)-smooth game`）
- **模板句**："PoA 界常用 smoothness：证明 `Σ cost_i(s_i*, s_{-i}) ≤ λ · OPT + μ · Cost(s)`，直接推出 Nash 的 cost ≤ λ/(1-μ) · OPT。"

---

## 通用"背后的逻辑"备忘

- 看到**归纳** → 问"基础情形 + 归纳步怎么衔接"
- 看到**反证** → 问"从反面假设推出什么矛盾"
- 看到**构造** → 问"这个构造为什么存在、为什么是对的"
- 看到**Lyapunov / potential function** → 问"这个函数为什么单调变化 + 为什么有界"
- 看到**concentration / expectation argument** → 问"为什么独立性 / 鞅结构 / bounded difference 成立"
- 看到**对偶 / 松弛** → 问"松弛了什么、松弛可行域和原问题什么关系"

这些问题即使你不懂具体领域，也能帮你写出有营养的 `theorem` 卡片。
