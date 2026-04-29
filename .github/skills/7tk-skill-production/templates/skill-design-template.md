# Skill Design Template

本模板用于新技能从设计到配表的一次成型。先填设计稿，再映射到 Skill.xlsx。

## Direct Use

直接复制下面整块内容，新技能按一份一填。

```md
# 技能设计单

## 1. 基础信息

- 技能ID:
- 技能名:
- 技能池类型: common / exclusive / weapon / rage / enemy
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: auto_cd / passive / weapon_attack / manual_rage / enemy_melee / enemy_ranged
- 技能类型: active / passive
- 最大等级:

## 2. 战斗定位

- 目标职业定位:
- 想强化的战斗体验:
- 主要差异化维度: 范围 / 弹道 / 次数 / 命中路径 / 特殊机制
- 为什么它不该只是原地圆圈范围:

## 3. 核心行为

- 基础施放行为:
- 命中路径:
- 目标选择:
- 是否有位移/牵引/击退/浮空/倒地:
- 玩家肉眼能看到的反馈:

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长:
- Max 质变:
- Max 为什么是质变而不是纯数值:

## 5. 配表映射

- description:
- effectType:
- effectValue:
- effectScaling:
- radius:
- duration:
- hitCount:
- targetingMode:
- upgradeTags:
- upgradeValues:
- maxUpgradeTags:
- maxUpgradeValues:
- upgradeSummary:
- maxUpgradeSummary:

## 6. 表现与反馈

- castTime:
- projectileSpeed:
- coneAngleDeg:
- projectileVisualType:
- impactShakeDuration:
- impactShakeIntensity:
- abnormalType:
- abnormalTriggerRate:
- abnormalShakeDuration:
- abnormalShakeIntensity:
- color:
- iconResourceId:
- AB资源现状: 已有 / 需新增 / 需替换
- AB验收要求: SkillPickPanel、技能栏、其他入口不允许空图

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展:
- Projectile / MeleeSwing 是否需要新参数:
- BattleScene 需要新增或修改的分支:
- SkillManager 需要新增或修改的钩子:
- SkillPickPanel 需要新增或修改的提示:

## 8. 验收方案

- 直达战斗链接:
- 重点观察项1:
- 重点观察项2:
- 重点观察项3:
- AB资源检查: iconResourceId 对应资源已入包并显示正常
- 需要通过的检查: typecheck / build / 实机战斗观感
```

## Fast Fill Rules

- 先填“战斗定位”和“升级结构”，再填配表映射。
- `主要差异化维度` 至少写一个来自范围、弹道、次数、特殊机制。
- `Max 质变` 必须回答“新增了什么行为”，不要写“伤害更高”。
- 如果是 Rage 技，`最大等级` 通常为 1，并把终端爆发写成固有效果，不要写伪升级。
- 如果是被动技，必须写清触发时机和战斗中的可见反馈。
- 新技能要把 AB 资源状态写清楚；如果图标资源没补齐，不能视为正式落地。

## Example

```md
# 技能设计单

## 1. 基础信息

- 技能ID: skill_arcane_bloom
- 技能名: 奥术绽放
- 技能池类型: exclusive
- 绑定英雄ID: hero_abyss_mage
- 绑定武器ID:
- 触发方式: auto_cd
- 技能类型: active
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 法系中距离清群
- 想强化的战斗体验: 先穿透再爆开，强调命中后的二次扩散
- 主要差异化维度: 弹道 / 范围 / 特殊机制
- 为什么它不该只是原地圆圈范围: 卖点是沿路径压线后在终点绽放，而不是脚下爆炸

## 3. 核心行为

- 基础施放行为: 向前发射一枚穿透奥术核，飞行末端爆开
- 命中路径: 线性穿透 + 终点爆发
- 目标选择: 按当前面朝方向施放
- 是否有位移/牵引/击退/浮空/倒地: 命中时小概率浮空
- 玩家肉眼能看到的反馈: 飞行核体逐渐变亮，终点爆出环状碎弹

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级增加穿透距离和终爆半径
- Max 质变: 终点爆炸后额外分裂4枚追击碎弹
- Max 为什么是质变而不是纯数值: 从单段终爆变成终爆 + 追击补刀

## 5. 配表映射

- description: 发射穿透奥术核，升级增加穿透距离与终爆范围，满级后爆开4枚追击碎弹
- effectType: damage
- effectValue: 54
- effectScaling: 22
- radius: 84
- duration: 0
- hitCount: 1
- targetingMode: type2
- upgradeTags: pierceDistance;blastRadius
- upgradeValues: 24;8
- maxUpgradeTags: splitProjectileCount;splitDamageFactor
- maxUpgradeValues: 4;0.5
- upgradeSummary: 增加穿透距离与终爆范围
- maxUpgradeSummary: 终点爆炸后分裂4枚追击碎弹

## 6. 表现与反馈

- castTime: 0.12
- projectileSpeed: 360
- coneAngleDeg: 0
- projectileVisualType: projectile
- impactShakeDuration: 90
- impactShakeIntensity: 0.0022
- abnormalType: float
- abnormalTriggerRate: 0.1
- abnormalShakeDuration: 100
- abnormalShakeIntensity: 0.0026
- color: 8e63ff
- iconResourceId: icon_skill_arcane_bloom
- AB资源现状: 需新增
- AB验收要求: SkillPickPanel、技能栏、其他入口不出现空图

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: Projectile 需要支持终爆后分裂子弹
- BattleScene 需要新增或修改的分支: 新增奥术核终点爆裂与分裂逻辑
- SkillManager 需要新增或修改的钩子: 无
- SkillPickPanel 需要新增或修改的提示: 复用现有升级摘要显示

## 8. 验收方案

- 直达战斗链接: 待接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 飞行路径是否清晰可读
- 重点观察项2: 终点爆炸与追击碎弹是否形成明显满级质变
- 重点观察项3: 浮空反馈是否和命中特效同步
- AB资源检查: icon_skill_arcane_bloom 已入包且 UI 显示正常
- 需要通过的检查: typecheck / build / 实机战斗观感
```

## How To Apply Directly

1. 复制模板整块内容，先填一份技能设计单。
2. 用 references/skill-field-dictionary.md 把“配表映射”段逐项转换成 Skill.xlsx 字段。
3. 如果是新机制，先在“运行时落点”段明确 BattleScene、Projectile、MeleeSwing、SkillManager 谁负责。
4. 技能实现后，把“直达战斗链接”补到 docs/dev-battle-shortcuts.md，作为后续回归入口。