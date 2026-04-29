---
name: 7tk-skill-production
description: "Use when designing, expanding, balancing, implementing, or validating in-run skills, weapon attack upgrades, active/passive/rage skill behaviors, max-level transformations, battle feedback, or skill config-to-runtime delivery for 7T_King."
---

# 7T_King Skill Production Skill

## Context Bootstrap

开始任何局内技能设计或制作前，按顺序刷新以下上下文：

1. docs/memory/project-memory.md
2. AI-GUIDE.md
3. module-yaml/combat-system.yaml
4. module-yaml/hero-system.yaml
5. module-yaml/weapon-system.yaml
6. .github/skills/7tk-config-table/SKILL.md
7. .github/skills/7tk-stat/SKILL.md
8. src/data/tables/skill-data.ts
9. src/scenes/BattleScene.ts
10. src/systems/weapon/WeaponSystem.ts
11. src/systems/combat/SkillManager.ts
12. src/ui/panels/SkillPickPanel.ts
13. docs/dev-battle-shortcuts.md

如本次改动涉及异常状态、佣兵联动或敌方受击表现，补读：

- /memories/repo/skill-abnormal-routing.md
- src/entities/projectile/Projectile.ts
- src/entities/projectile/MeleeSwing.ts

配表和设计时直接复用以下资产：

- references/skill-field-dictionary.md
- references/formal-skill-delivery-checklist.md
- templates/skill-design-template.md
- examples/common-abnormal-skills.md
- examples/common-passive-abnormal-skills.md

## Use When

- 你在设计新的局内技能、普攻升级、主动技、被动技或怒气技。
- 你在扩展技能升级链路，希望把配置、提示和运行时一次做完整。
- 你在审查某个技能是否只有数值成长、是否缺少 Max 质变。
- 你在把技能表字段接入运行时表现、命中反馈和验收链路。
- 你在修正技能演出、命中范围、弹道数量、分裂、连锁、回响等战斗反馈问题。

## Default Execution Mode

除非用户明确要求“只做方案”或“先不要接代码”，否则“新增技能”默认按正式版本落地处理：

- 不只出设计稿
- 不只更新示例文档
- 不只停在 Skill.xlsx 概念层
- 必须走完 references/formal-skill-delivery-checklist.md 的正式交付链路

## Authority

- 局内技能的唯一正式可信数据来源是 Skill.xlsx 及其导表产物 src/data/tables/skill-data.ts。
- 技能规则与设计边界以 module-yaml/combat-system.yaml 为准。
- 技能字段结构与导表约定以 .github/skills/7tk-config-table/SKILL.md 为准。
- scripts/gen-skill-xlsx.ts、data_excel/Skill.xlsx、src/data/tables/skill-data.ts 必须保持同链路一致；运行时代码只能消费这些正式数据，不得写死技能数值、targetingMode、升级结构、触发条件或其他技能设定来绕过配表。
- skill-data.ts、Skill.xlsx、生成脚本、运行时代码出现冲突时，以修正配置源和重新导表为准，不接受通过代码特判长期覆盖配表。

## Production Chain

本项目局内技能的标准制作链路固定为七步，缺一项都不算完成：

1. 明确战斗目标
   - 先定义技能要改变什么战斗体验：覆盖范围、攻击频率、命中路径、目标数、位移、连锁、回响、召唤或终结效果。
   - 升级收益必须能在战斗中立刻感知，而不是只改面板数字。

2. 先定升级结构，再写数值
   - 先写普通升级段和 Max 质变段，再补具体数值。
   - 每个技能都要回答三个问题：前几级怎么渐进变化、满级如何质变、玩家在画面上如何感知。

3. 落 Skill 配置
   - 技能配置链路为：scripts/gen-skill-xlsx.ts → data_excel/Skill.xlsx → scripts/export-tables.ts → src/data/tables/skill-data.ts。
   - 这条链路是技能唯一正式可信数据来源；技能设计、数值、targetingMode、升级结构、触发方式都必须落实到这里。
   - 需要通过字段明确普通升级和 Max 质变，不能把关键机制只写在备注里。
   - 新技能不能只停留在模板、示例或文档里，必须真正写回 Skill 配置源并导出到 skill-data.ts。

4. 落 AB 资源
   - 新技能写了 iconResourceId，不代表资源已正式交付；必须补齐对应 AB 资源并确认游戏内能正常加载显示。
   - 至少要覆盖技能图标资源，避免 SkillPickPanel、技能栏或其他入口出现空图、错图或回退占位。
   - 以后新增技能时，AB 资源未补齐，不算正式 ok。

5. 落 UI 提示
   - SkillPickPanel 必须能直接显示升级收益和 Max 收益。
   - 玩家在三选一阶段就应能看出该技能的成长方向和满级看点。

6. 落运行时
   - WeaponSystem、SkillManager、BattleScene、Projectile、MeleeSwing 等链路要把配置真正转成攻击行为、命中反馈和特效。
   - 任何写进技能表的机制承诺，都必须在运行时有对应分支或钩子。
   - 运行时允许做“读取配置后的执行实现”，不允许把技能设定本身写死在代码里替代配表。

7. 落验收与修正
   - 用直达战斗链接快速验收战斗观感。
   - 每轮改动后至少跑 npm run typecheck 和 npm run build。
   - 发现观感问题时优先修根因，不要只调数值掩盖问题。
   - 通用技能还要确认它已进入 SkillManager 的 common pool，并能在局内 3 选 1 中正常随机出现。

## Core Design Rules

### 1. 差异化必须来自可感知机制

局内技能升级的差异化只能优先从以下维度建立：

- 攻击范围
- 弹道形态与路径
- 攻击次数或弹体数量
- 命中目标数与穿透逻辑
- 分裂、回弹、连锁、回响、后续追击
- 位移、牵引、推开、聚怪、持续轨迹
- 明确的终端质变逻辑

不接受把“差异化”主要做成伤害、冷却、倍率、持续时间的微调。

### 2. Max 必须给质变，不只是数值放大

Max 级必须至少满足以下一项：

- 攻击形态变化
- 命中路径变化
- 目标选择逻辑变化
- 从单段变多段
- 从命中即止变穿透、分裂、回弹或连锁
- 增加独立追击、回响、冲击波、子弹体、后续段

如果满级只是在现有行为上加数值，不算合格的 Max 设计。

### 3. 普攻必须按职业武器做手感分型

近战、法系、远程的普通攻击必须遵守不同方向：

- 近战：优先做攻击弧度、前方宽度、重击段、冲击波、连斩、终段爆发。
- 法系：优先做弹体大小、爆点范围、分叉、回响、穿透、追踪、回弹。
- 远程：优先做箭数、侧射、穿透、蓄力、分裂、扇形、串射。

### 4. 尽量摆脱原地圆圈范围

英雄技能和通用技能不要默认回到“原地施放圆圈范围”。

优先考虑：

- 线性轨迹
- 扇形扫击
- 指向性冲刺
- 锁敌连锁
- 多段落点
- 持续移动体
- 命中后派生体
- 终点爆发加沿途伤害

只有当技能主题本身就应该是定点爆发时，才使用原地圆圈。

### 5. 不要承诺无法升级的伪 Max

- 如果一个技能在局内结构上不会进入升级池，就不要给它写需要升级才能触发的 Max 质变。
- 怒气技这类终端技能，应改成固有终端效果，而不是伪装成不可达的满级收益。

## Current Config Contract

本轮技能升级链路新增并已使用以下字段：

- upgradeTags
- upgradeValues
- maxUpgradeTags
- maxUpgradeValues
- upgradeSummary
- maxUpgradeSummary

使用要求：

- 普通升级效果要拆成结构化 tag 和 value，避免只写自然语言备注。
- Max 质变要单独写入 maxUpgradeTags 和 maxUpgradeValues。
- upgradeSummary 和 maxUpgradeSummary 用于 SkillPickPanel 和验收说明，不可缺失。
- 导出后的数组为空时按现有链路导出为 null-safe 结果，运行时读取时必须做空值兼容。

## Runtime Contract

### 攻击元数据必须走全链路

凡是会影响命中逻辑、异常状态、分裂、回响、后续派生的技能，必须保证关键元数据能从攻击创建一路传到命中回调：

- WeaponSystem.AttackRequest
- Projectile 或 MeleeSwing
- BattleScene 命中处理
- SkillManager 或对应技能分支

### 配置承诺必须有运行时落点

以下类型的配置，必须检查是否已真正接入 BattleScene 或相关实体：

- 攻击范围变化
- 弹道数量变化
- 穿透与分裂
- 连锁与回弹
- 被动触发
- 命中后派生
- Max 终端质变

### 杜绝代码写死技能设定

- 不允许在 BattleScene、SkillManager、WeaponSystem、Projectile、MeleeSwing 里用技能 ID 特判去长期覆盖 Skill.xlsx 已声明的 targetingMode、数值、升级结构、触发条件。
- 若发现配表与需求不符，先改 scripts/gen-skill-xlsx.ts 并重新导表，再调整运行时消费方式。
- 临时调试分支不能作为正式交付保留；合入前必须回收为配表驱动。

### 视觉反馈规则

- 玩家必须能从挥砍轨迹、弹体形态、命中火花、终点爆发中看出升级结果。
- Graphics 类特效如果要做缩放或旋转，先 setPosition，再用局部坐标绘制，避免出现朝右下漂移的错位。
- 短生命周期的近战命中体默认锁定在出手帧，不要无条件跟随角色移动；只有拖尾、持续扫击、引导型技能才显式跟随。

### 被动与特殊机制

- 被动技能不能只在描述层面存在，必须有明确触发时机和表现反馈。
- 如果技能声称会触发回响、光环、反击、低血狂暴、暴击处决等效果，必须在运行时有独立钩子或处理分支。

## Validation Loop

每次技能改动都按下面顺序验收：

1. 校对 Skill 配置、升级摘要和 Max 摘要是否齐全。
2. 确认导表产物已更新，运行时代码读取的是最新 skill-data.ts，且没有代码写死覆盖配表。
3. 在 SkillPickPanel 中检查三选一文本是否能读出成长曲线。
4. 在真实战斗升级流程中确认新技能能进入随机候选，不只是 URL 预置可用。
5. 用 docs/dev-battle-shortcuts.md 的直达链接验证真实战斗观感。
6. 跑 npm run typecheck。
7. 跑 npm run build。
8. 若发现问题，优先回查 BattleScene、Projectile、MeleeSwing、SkillManager 的真实执行路径。

## Delivery Checklist

技能相关任务未完成，直到以下项目全部满足：

- 设计目标清晰，符合本 skill 的差异化规则。
- Skill 配置字段、摘要、Max 质变已落表。
- iconResourceId 对应的 AB 资源已补齐，并在游戏内正常显示。
- 导表链路已更新并产出最新 skill-data.ts。
- 运行时代码未通过技能 ID 特判写死技能设定来替代配表。
- 已确认新技能会进入对应技能池，并能在游戏内正常出现。
- SkillPickPanel 已能展示升级收益。
- 运行时已接入真实攻击行为和命中反馈。
- 直达战斗验收已通过。
- typecheck 和 build 通过。

## Template Workflow

后续新增技能时，默认按下面顺序直接套用：

1. 复制 templates/skill-design-template.md 里的模板块。
2. 先填“战斗定位”“核心行为”“升级结构”，确认技能确实满足差异化和 Max 质变要求。
3. 再用 references/skill-field-dictionary.md 把设计稿逐项映射到 Skill.xlsx 字段。
4. 完成配表后，再进 BattleScene / SkillManager / Projectile / MeleeSwing 接运行时。
5. 最后把验收链接补到 docs/dev-battle-shortcuts.md。

## Formalization Rule

以后凡是“做一个新技能”“补几个新技能”“扩一个技能方向”，默认都要额外完成：

1. 写回 scripts/gen-skill-xlsx.ts
2. 生成 data_excel/Skill.xlsx
3. 导出 src/data/tables/skill-data.ts
4. 补齐 iconResourceId 对应的 AB 资源并确认 UI 不空图
5. 确认 SkillManager 技能池可出现
6. 接 BattleScene 或相关运行时分支
7. 补 docs/dev-battle-shortcuts.md
8. 跑 typecheck 和 build

如果只完成其中一部分，不能视为正式落地。

## Canonical Examples From This Round

本轮已形成的标准样例，可作为后续设计基准：

- 剑盾：宽斩前压，满级补连段或终段强化。
- 大剑：重击落地，满级追加冲击波或后震。
- 法杖：爆点扩大，满级追加子弹体或后续爆裂。
- 法书：束线延展，满级产生分叉或旁支束流。
- 十字弩：穿透和侧箭成长，满级形成明显多线射击。
- 长弓：蓄力与贯穿成长，满级形成分裂或终点扩散。
- 连锁闪电：必须做真实跳链，不接受伪范围圈替代。

## Common Pitfalls

- 只改伤害和冷却，玩家在战斗中感知不到升级。
- 表里写了 Max 质变，运行时没有真正实现。
- 技能仍然退化成原地圆圈 AOE。
- Rage 技写成不可达的升级链。
- Graphics 用世界坐标绘制后再整体缩放，导致命中特效漂移。
- 近战挥砍中心、受击判定和视觉弧线不一致。

## Guardrails

- 本 skill 负责局内技能从设计到运行时的完整制作规范，不代替具体数值拍板。
- 数值投放仍要服从 module-yaml/stat-distribution.yaml 和对应系统 YAML。
- 如技能设计会影响表结构，先遵守 7tk-config-table skill，再改导表链路。
- 如技能演出会影响 HUD 或面板信息架构，先补看 7tk-ui-design skill。