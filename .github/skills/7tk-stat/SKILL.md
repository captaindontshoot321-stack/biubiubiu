---
name: 7tk-stat
description: "Use when balancing game numbers, validating formulas, reviewing stat distribution ownership, tuning skill/weapon growth curves, checking DPS/TTK consistency, or auditing numeric risk for 7T_King."
---

# 7T_King Stat Balance Skill

## Context Bootstrap

开始任何数值相关工作前，按顺序刷新以下上下文：

1. `docs/memory/project-memory.md`
2. `AI-GUIDE.md`
3. `module-yaml/stat-distribution.yaml`
4. 任务涉及系统对应的 `module-yaml/{system}.yaml`
5. 任务涉及的数据表导出产物 `src/data/tables/*.ts`
6. 如改局内技能，补读 `.github/skills/7tk-skill-production/SKILL.md`
7. 如改配表结构或字段，补读 `.github/skills/7tk-config-table/SKILL.md`

## Use When

- 你在做技能、武器、英雄、装备、宝石、佣兵、关卡等任何数值平衡。
- 你在修改伤害、攻速、冷却、覆盖范围、触发率、成长倍率、掉落概率或经济产出。
- 你需要校验“改完后是否更合理”，而不是只改一组看起来顺眼的数字。
- 你需要评审数值方案是否违反六维分离或跨系统重复投放属性。
- 你需要在交付前做边界测试、回归检查和风险清单。

## Core Intent

本 skill 的目标不是生成一组“好看数值”，而是保证：

1. 数值归属正确（先合法，再平衡）。
2. 成长曲线可解释（先结构，再微调）。
3. 实战体感可感知（先战斗反馈，再面板数字）。
4. 修改影响可追踪（先验证，再交付）。

## Authority

- 属性归属和投放边界以 `module-yaml/stat-distribution.yaml` 为最高约束。
- 系统规则以上游 `module-yaml/{system}.yaml` 为准。
- 正式数值数据以 `data_excel/*.xlsx` 与导表产物 `src/data/tables/*.ts` 为准。
- 若运行时代码与导表数据冲突，优先修配置源并重新导表，不靠长期代码特判兜底。

## Numeric Validation Framework

每次改数值，至少完成以下 6 类检查。

### 1. Ownership Check（归属合法性）

- 每个新增或改动属性必须映射到唯一归属模块。
- 如果同一属性跨多个系统重复加成，必须给出明确叠加规则或回收冗余来源。
- 违反六维分离的改动必须拒绝，不进入实现。

### 2. Formula Structure Check（公式结构）

- 先确认公式结构，再调常数。
- 公式必须可拆解为输入、过程、输出三层。
- 避免“黑盒常数堆叠”：同一结果由多个隐式倍率叠乘且不可追踪。

### 3. Growth Curve Check（成长曲线）

- 关键成长项要满足单调性或明确的分段拐点。
- 升级收益不能出现长段无感区。
- Max/终阶变化必须提供行为质变或显著战斗反馈，不只放大数字。

### 4. Scenario Check（场景验证）

至少覆盖 3 档场景：

- 低配起步（初期资源与低等级）。
- 中期成型（主流构筑）。
- 高配上限（满级或毕业构筑）。

每档至少记录：输入配置、关键输出、与预期偏差。

### 5. Boundary Check（边界和极值）

- 验证 0、最小、最大、临界触发值四类边界。
- 概率、冷却、攻速、减伤、穿透等字段要检查上下限钳制。
- 防止出现负值溢出、无限循环触发、收益反转。

### 6. Regression Check（回归影响）

- 检查改动是否改变无关系统体验。
- 检查同池候选是否被单一方案挤压（例如 3 选 1 长期只选同一技能）。
- 检查 UI 文案与实际数值是否一致。

## Practical Heuristics

数值设计默认遵守以下启发式规则：

1. 每次改动优先调 1 到 2 个关键杠杆，不一次改全链路。
2. 同一目标优先改机制参数，再改伤害倍率。
3. 若体验问题来自命中路径或覆盖逻辑，不要只调面板伤害。
4. 稀有高波动收益要配冷却、触发条件或软上限。
5. 任何“理论很强但实战不稳定”的方案都要补稳定性指标。

## Delivery Requirements

数值任务未完成，直到以下项全部满足：

- 已完成归属校验（Ownership Check）。
- 已完成曲线与边界验证（Growth + Boundary）。
- 已记录至少三档场景验证结果。
- 如涉及配表，已走导表链路并更新运行时数据读取。
- 如涉及战斗表现，已做真实战斗验收而非仅面板验收。
- 已执行 `npm run typecheck` 与 `npm run build`（若当前任务涉及代码改动）。

## Anti-Patterns

- 只看单次伤害，不看时间维度（DPS/覆盖/触发频率）。
- 只看均值，不看上下限和波动。
- 把多系统问题简化为“再加 10% 伤害”。
- 未校验属性归属就新增字段。
- 文案说有提升，实战体感无变化。

## Output Template

每次输出数值结论，建议使用以下最小结构：

1. 目标：本次要修正的体验问题。
2. 改动：改了哪些杠杆、为什么。
3. 验证：三档场景与边界结果。
4. 风险：潜在副作用和监控点。
5. 结论：是否可合入，若不可合入下一步怎么改。
