# Common Passive Abnormal Skills

本文件提供 3 个通用被动技能设计单，分别围绕浮空、击退、倒地三种异常状态建立长期收益和满级质变。

- 技能池统一为 `common`
- 全部是 `passive`
- 必须有明确触发时机和可见反馈
- 设计目标是补足“异常状态不是只控一下，而是能形成持续战斗回报”

---

# 技能设计单

## 1. 基础信息

- 技能ID: skill_sky_seal
- 技能名: 凌空印记
- 技能池类型: common
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: passive
- 技能类型: passive
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 给所有职业补足“浮空后有后续收益”的持续追击能力
- 想强化的战斗体验: 敌人被抬起后不是只停顿一下，而是会被额外追击、打出明显空中处决节奏
- 主要差异化维度: 特殊机制 / 次数
- 为什么它不该只是原地圆圈范围: 卖点来自异常后的追击机制，不是一个额外 AOE 圈

## 3. 核心行为

- 基础施放行为: 敌人被浮空后会被挂上短暂印记，印记期间第一次再受击会触发追击风刃
- 命中路径: 依附于浮空目标，追击从英雄朝目标飞出
- 目标选择: 被浮空的敌人
- 是否有位移/牵引/击退/浮空/倒地: 不直接施加新位移，围绕浮空目标触发追击
- 玩家肉眼能看到的反馈: 浮空敌人脚下出现淡青印环，再次命中时会有一道追击风刃斜切过去

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级提高浮空印记持续时间和追击伤害系数
- Max 质变: 浮空目标被追击命中后，会向最近另一名敌人再跳一次短追击
- Max 为什么是质变而不是纯数值: 从单目标追击变成带次级跳击的空中连锁

## 5. 配表映射

- description: 浮空目标会被刻下印记，再次受击触发追击风刃，满级后追击会再跳向附近敌人
- effectType: buff
- effectValue: 0.12
- effectScaling: 0.08
- radius: 120
- duration: 1.2
- hitCount: 1
- targetingMode:
- upgradeTags: markDuration;markDamageFactor
- upgradeValues: 0.15;0.1
- maxUpgradeTags: echoProjectileCount;echoDamageFactor
- maxUpgradeValues: 1;0.6
- upgradeSummary: 增加浮空印记持续时间与追击伤害
- maxUpgradeSummary: 追击命中后再跳向附近1名敌人

## 6. 表现与反馈

- castTime: 0
- projectileSpeed: 420
- coneAngleDeg: 0
- projectileVisualType: projectile
- impactShakeDuration: 70
- impactShakeIntensity: 0.0018
- abnormalType:
- abnormalTriggerRate: 0
- abnormalShakeDuration: 0
- abnormalShakeIntensity: 0
- color: bfefff
- iconResourceId: icon_skill_sky_seal

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: 否，优先复用现有追击弹体或新增轻量追击 variant
- BattleScene 需要新增或修改的分支: 需要在异常命中后记录浮空印记，并在后续命中时触发追击
- SkillManager 需要新增或修改的钩子: 被动触发钩子，围绕浮空目标监听后续命中
- SkillPickPanel 需要新增或修改的提示: 复用升级摘要和 Max 摘要

## 8. 验收方案

- 直达战斗链接: 接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 浮空目标是否有明确印记反馈
- 重点观察项2: 追击触发是否稳定，不会漏判
- 重点观察项3: 满级后的二段跳击是否清晰可读
- 需要通过的检查: typecheck / build / 实机战斗观感

---

# 技能设计单

## 1. 基础信息

- 技能ID: skill_repel_resonance
- 技能名: 震退共振
- 技能池类型: common
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: passive
- 技能类型: passive
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 给近战和中距技能补足“击退不是白推”的压场收益
- 想强化的战斗体验: 敌人被推开时会带出共振冲刷，让开路动作兼具清线回报
- 主要差异化维度: 特殊机制 / 范围
- 为什么它不该只是原地圆圈范围: 核心是沿击退方向产生后续冲刷，不是原地再炸一次

## 3. 核心行为

- 基础施放行为: 敌人被击退时，会沿被推开的轨迹留下短促震痕，对路径上的其他敌人造成刮擦伤害
- 命中路径: 贴着击退路径生成短线冲刷
- 目标选择: 被击退目标的实际位移轨迹
- 是否有位移/牵引/击退/浮空/倒地: 不新增位移，利用已有击退结果做共振冲刷
- 玩家肉眼能看到的反馈: 敌人被推开的瞬间，地面会亮起一条短促金色震痕并快速扫过路径

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级提高震痕长度和共振伤害系数
- Max 质变: 被共振扫过的敌人若再次受击退，会立刻爆出小型扇形回冲波
- Max 为什么是质变而不是纯数值: 从单次路径刮擦变成可连锁扩散的击退网络

## 5. 配表映射

- description: 击退目标会在路径上留下震痕冲刷敌人，满级后连锁击退会爆出回冲波
- effectType: buff
- effectValue: 0.1
- effectScaling: 0.08
- radius: 90
- duration: 0.3
- hitCount: 1
- targetingMode:
- upgradeTags: shockwaveWidth;shockwaveLength
- upgradeValues: 8;14
- maxUpgradeTags: returnSweepCount;returnSweepDamageFactor
- maxUpgradeValues: 1;0.55
- upgradeSummary: 增加震痕长度与共振伤害
- maxUpgradeSummary: 连锁击退时爆出1次回冲波

## 6. 表现与反馈

- castTime: 0
- projectileSpeed: 0
- coneAngleDeg: 36
- projectileVisualType: charge
- impactShakeDuration: 80
- impactShakeIntensity: 0.0022
- abnormalType:
- abnormalTriggerRate: 0
- abnormalShakeDuration: 0
- abnormalShakeIntensity: 0
- color: f8d07a
- iconResourceId: icon_skill_repel_resonance

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: 否，优先复用现有冲击波/线段判定逻辑
- BattleScene 需要新增或修改的分支: 在击退应用成功后追加震痕路径伤害与满级回冲波
- SkillManager 需要新增或修改的钩子: 被动触发钩子，围绕 knockback 生效
- SkillPickPanel 需要新增或修改的提示: 复用升级摘要和 Max 摘要

## 8. 验收方案

- 直达战斗链接: 接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 震痕是否和击退路径严格对齐
- 重点观察项2: 路径冲刷是否确实能刮到侧后方敌人
- 重点观察项3: 满级回冲波是否形成连续开路感
- 需要通过的检查: typecheck / build / 实机战斗观感

---

# 技能设计单

## 1. 基础信息

- 技能ID: skill_fall_harvest
- 技能名: 倒地收割
- 技能池类型: common
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: passive
- 技能类型: passive
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 给慢重击和落点技补足“压倒后要有终结收益”的收尾能力
- 想强化的战斗体验: 敌人被砸倒后会触发收割打击，让倒地成为一个清场节点
- 主要差异化维度: 次数 / 特殊机制
- 为什么它不该只是原地圆圈范围: 关键体验是围绕倒地目标触发收割，不是一个常驻脚下圈

## 3. 核心行为

- 基础施放行为: 敌人倒地后，其落点会在短延迟后触发一次垂直收割斩击
- 命中路径: 以倒地目标落点为中心的垂直落斩
- 目标选择: 倒地目标及其近邻
- 是否有位移/牵引/击退/浮空/倒地: 不新增控制，围绕倒地后的收割打击展开
- 玩家肉眼能看到的反馈: 敌人倒地落点会短暂出现灰白裂印，随后一记重斩垂直劈下

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级提高收割半径和收割伤害系数
- Max 质变: 收割击杀目标后，会在前方再补一记短距离追斩
- Max 为什么是质变而不是纯数值: 从单点倒地惩罚变成倒地终结后还能接续前压追斩

## 5. 配表映射

- description: 倒地目标会在落点触发收割重斩，升级增加收割范围与伤害，满级后击杀再补一记追斩
- effectType: buff
- effectValue: 0.14
- effectScaling: 0.08
- radius: 86
- duration: 0.35
- hitCount: 1
- targetingMode:
- upgradeTags: radius;followupDamageFactor
- upgradeValues: 10;0.08
- maxUpgradeTags: followupProjectileCount;followupDamageFactor
- maxUpgradeValues: 1;0.7
- upgradeSummary: 增加收割范围与收割伤害
- maxUpgradeSummary: 收割击杀后向前补1记追斩

## 6. 表现与反馈

- castTime: 0
- projectileSpeed: 360
- coneAngleDeg: 0
- projectileVisualType: charge
- impactShakeDuration: 95
- impactShakeIntensity: 0.0028
- abnormalType:
- abnormalTriggerRate: 0
- abnormalShakeDuration: 0
- abnormalShakeIntensity: 0
- color: d8dde6
- iconResourceId: icon_skill_fall_harvest

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: 可复用现有终点爆发/追斩逻辑
- BattleScene 需要新增或修改的分支: 在 knockdown 成功后记录落点并触发延迟收割；满级补追斩
- SkillManager 需要新增或修改的钩子: 被动触发钩子，围绕 knockdown 生效
- SkillPickPanel 需要新增或修改的提示: 复用升级摘要和 Max 摘要

## 8. 验收方案

- 直达战斗链接: 接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 倒地后裂印和收割斩是否形成稳定节奏
- 重点观察项2: 收割范围是否既清楚又不过度溢出
- 重点观察项3: 满级追斩是否能形成明确的前压补刀感
- 需要通过的检查: typecheck / build / 实机战斗观感