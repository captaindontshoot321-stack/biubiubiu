# Skill Field Dictionary

本文档对应当前 Skill.xlsx / skill-data.ts 的实际字段契约，用于策划配表、程序接入和验收对齐。

## Usage

- 先用 templates/skill-design-template.md 完成技能设计。
- 再按本文档把设计内容映射到 Skill.xlsx 字段。
- 涉及新字段时，先确认是否真的是新增能力，而不是已有字段或 upgrade tag 可以表达。

## Core Identity

| 字段 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| id | string | 是 | 技能唯一 ID，建议 `skill_` / `rage_` / `skill_weapon_` / `skill_enemy_` 前缀 | `skill_chain_lightning` |
| name | string | 是 | 技能显示名 | `连锁闪电` |
| poolType | string | 是 | 技能池类型：`common` / `exclusive` / `weapon` / `rage` / `enemy` | `exclusive` |
| boundHeroId | string | 条件 | 专属技、怒气技绑定英雄；公共技留空 | `hero_abyss_mage` |
| boundWeaponId | string | 条件 | 武器技绑定武器；非武器技留空 | `weapon_staff` |
| triggerType | string | 是 | 触发方式：`auto_cd` / `passive` / `weapon_attack` / `manual_rage` / `enemy_melee` / `enemy_ranged` | `weapon_attack` |
| skillType | string | 是 | `active` 或 `passive` | `active` |
| maxLevel | int | 是 | 主动/被动通常为 5，武器普攻为 10，怒气/敌技多为 1 | `5` |

## Timing And Core Effect

| 字段 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| cooldown | float | 是 | 技能 CD，秒；被动填 0 | `5` |
| description | string | 是 | 玩家可读的总描述，必须包含成长方向和满级看点 | `闪电在多个目标间弹射，满级时终点爆出短链` |
| effectType | string | 是 | `damage` / `buff` / `heal` / `aura` | `damage` |
| effectValue | float | 是 | 基础效果值；伤害、治疗、增益等的基础量 | `60` |
| effectScaling | float | 是 | 每级基础成长值；若主要靠质变，也应保留合理底层成长 | `25` |
| radius | int | 是 | 范围、搜索半径、爆点或基础长度的核心尺寸 | `200` |
| duration | float | 是 | 持续时间，非持续技填 0 | `2.2` |
| hitCount | int | 是 | 命中段数、脉冲次数或基础跳链次数 | `3` |
| targetingMode | string | 条件 | 常用：`type1` 自动找最近敌人，`type2` 按面朝方向施放，被动可空 | `type2` |

## Upgrade Contract

这组字段是本轮技能制作规范的核心，不允许缺升级摘要或 Max 摘要。

| 字段 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| upgradeTags | string[] | 建议 | 普通升级标签数组，与 `upgradeValues` 一一对应 | `projectileCount;radius` |
| upgradeValues | float[] | 建议 | 普通升级数值数组 | `1;28` |
| maxUpgradeTags | string[] | 条件 | 满级质变标签数组；无 Max 时留空 | `splitProjectileCount;splitDamageFactor` |
| maxUpgradeValues | float[] | 条件 | 满级质变数值数组 | `6;0.45` |
| upgradeSummary | string | 是 | 玩家在升级面板一眼能读懂的成长摘要 | `增加弹射目标数与搜索半径` |
| maxUpgradeSummary | string | 是 | 满级质变摘要；若技能无升级链可写固有终端效果说明 | `最后目标向周围放出6道短链` |

## Cast And Projectile Presentation

| 字段 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| castTime | float | 是 | 施放前摇；即时技填 0 | `0.18` |
| projectileSpeed | float | 是 | 弹体移动速度；非弹体填 0 | `380` |
| coneAngleDeg | int | 是 | 扇形总角度；非扇形填 0 | `68` |
| projectileVisualType | string | 条件 | 常用：`projectile` / `beam` / `rapid` / `charge` / `enemy_projectile` / `enemy_magic` | `beam` |

## Hit Feedback And Abnormal

| 字段 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| impactShakeDuration | int | 是 | 命中震屏时长，毫秒 | `100` |
| impactShakeIntensity | float | 是 | 命中震屏强度，0-1 | `0.0028` |
| abnormalType | string | 条件 | `float` / `knockback` / `knockdown`，无则留空 | `knockback` |
| abnormalTriggerRate | float | 是 | 异常触发率，0-1；无异常填 0 | `0.14` |
| abnormalShakeDuration | int | 是 | 异常触发附加震屏时长 | `120` |
| abnormalShakeIntensity | float | 是 | 异常触发附加震屏强度 | `0.0032` |

## Resource Binding

| 字段 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| color | string | 是 | 技能主色，hex，无 `#` | `9944ff` |
| iconResourceId | string | 建议 | 图标资源 ID，可留空但正式技能建议填写 | `icon_skill_chain_lightning` |

## Common Upgrade Tags

以下是本轮已经落地并建议复用的高频 tag 命名方向。能复用就不要新造词。

| tag | 适用方向 | 含义 |
|---|---|---|
| radius | 范围技/近战技 | 基础作用范围扩大 |
| blastRadius | 爆点弹体 | 爆炸范围扩大 |
| projectileCount | 弹体技 | 增加弹体数量 |
| hitCount | 连击/链技 | 增加命中段数或跳链数 |
| duration | 持续技 | 持续时间增加 |
| coneAngleDeg | 扇形技 | 扇面变宽 |
| dashDistance | 位移技 | 冲刺或突进距离增加 |
| meleeArcDeg | 近战挥砍 | 挥砍夹角变大 |
| shockwaveWidth | 重击/地波 | 冲击波宽度增加 |
| beamLength | 光束技 | 光束长度增加 |
| beamWidth | 光束技 | 光束宽度增加 |
| pierceDistance | 穿透技 | 穿透距离或有效路径增加 |
| attackIntervalMs | 普攻连射 | 普攻间隔缩短 |
| chargeDamageFactor | 蓄力技 | 蓄力段额外伤害系数 |

## Max Upgrade Tag Patterns

满级质变建议优先落在这些模式：

| 模式 | 示例 tag |
|---|---|
| 追加后续段 | `aftershockHits`, `followupProjectileCount` |
| 分裂 / 分叉 | `splitProjectileCount`, `forkBeamCount` |
| 回卷 / 反斩 | `returnSweepCount`, `returnSlashDamageFactor` |
| 回响 / 追击 | `echoProjectileCount`, `echoDamageFactor` |
| 冲击波 / 终爆 | `terminalBurstRadius`, `finisherSlashRadius` |
| 触发条件型被动 | `attackPulseEvery`, `echoTriggerEvery`, `guardCooldownMs` |

## Mapping Rules

- 如果升级收益是“每级都变大”，优先放 `upgradeTags` + `upgradeValues`。
- 如果收益只在满级出现，放 `maxUpgradeTags` + `maxUpgradeValues`。
- 如果一个技能的关键卖点无法被 `description`、`upgradeSummary`、`maxUpgradeSummary` 三者同时说清，说明设计还不够收敛。
- `description` 负责完整说明，`upgradeSummary` 和 `maxUpgradeSummary` 负责快速读懂，不要互相替代。

## Minimum Completion Standard

一个技能在配表层面至少应满足：

- 身份字段完整
- 普通升级摘要存在
- Max 质变摘要存在
- 关键升级 tag/value 成对齐全
- 命中反馈和异常字段明确
- 图标和主色可用于 UI 呈现