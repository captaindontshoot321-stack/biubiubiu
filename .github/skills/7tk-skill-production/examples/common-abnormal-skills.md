# Common Abnormal Skills

本文件提供 3 个通用技能设计单，分别对应浮空、击退、倒地三种异常状态。

- 技能池统一为 `common`
- 三个技能都避免退化成原地圆圈范围
- 都按当前技能模板填写，可直接映射进 Skill.xlsx

---

# 技能设计单

## 1. 基础信息

- 技能ID: skill_gale_lift
- 技能名: 裂空升流
- 技能池类型: common
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: auto_cd
- 技能类型: active
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 通用控场清线技，适合给近战和法系补一段前方穿线压制
- 想强化的战斗体验: 沿前方路径切开敌阵，把首波敌人抬起，形成明显的空中停顿窗口
- 主要差异化维度: 命中路径 / 范围 / 特殊机制
- 为什么它不该只是原地圆圈范围: 卖点是前方裂风路径上的连续抬升，不是脚下定点炸开

## 3. 核心行为

- 基础施放行为: 朝面朝方向放出 3 段递进的裂风刃，依次向前推进并抬起路径上的敌人
- 命中路径: 线性分段推进
- 目标选择: 按当前面朝方向施放
- 是否有位移/牵引/击退/浮空/倒地: 命中时触发浮空
- 玩家肉眼能看到的反馈: 地面先出现三段淡白风痕，随后逐段炸起月牙形升流，把敌人抬到空中

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级增加推进长度和段数覆盖宽度，让抬升路径更长、更稳
- Max 质变: 最后一段升流末端再分裂出 2 道斜向上挑的追击风刃
- Max 为什么是质变而不是纯数值: 从单一路径控场变成主路径抬升 + 末端分叉追击，空域控制范围明显变化

## 5. 配表映射

- description: 向前释放递进升流风刃，升级增加推进距离与裂段宽度，满级后末端分裂出2道追击风刃
- effectType: damage
- effectValue: 44
- effectScaling: 18
- radius: 210
- duration: 0.45
- hitCount: 3
- targetingMode: type2
- upgradeTags: radius;coneAngleDeg
- upgradeValues: 24;4
- maxUpgradeTags: splitProjectileCount;splitDamageFactor
- maxUpgradeValues: 2;0.55
- upgradeSummary: 增加升流推进距离与裂段覆盖宽度
- maxUpgradeSummary: 末段分裂出2道斜向追击风刃

## 6. 表现与反馈

- castTime: 0.12
- projectileSpeed: 480
- coneAngleDeg: 18
- projectileVisualType: projectile
- impactShakeDuration: 95
- impactShakeIntensity: 0.0024
- abnormalType: float
- abnormalTriggerRate: 0.22
- abnormalShakeDuration: 110
- abnormalShakeIntensity: 0.0028
- color: dff6ff
- iconResourceId: icon_skill_gale_lift

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: Projectile 需要支持分段推进命中和末端分裂
- BattleScene 需要新增或修改的分支: 新增裂空升流的三段推进与末端分叉逻辑
- SkillManager 需要新增或修改的钩子: 无
- SkillPickPanel 需要新增或修改的提示: 复用现有升级摘要与 Max 摘要显示

## 8. 验收方案

- 直达战斗链接: 接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 三段推进是否明显可读，而不是糊成一个范围块
- 重点观察项2: 浮空触发是否和风刃抬升节奏一致
- 重点观察项3: 满级分叉是否能明显扩大空域覆盖
- 需要通过的检查: typecheck / build / 实机战斗观感

---

# 技能设计单

## 1. 基础信息

- 技能ID: skill_iron_tide
- 技能名: 铁潮横推
- 技能池类型: common
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: auto_cd
- 技能类型: active
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 通用前场解压技，适合给近战和远程补前方开路空间
- 想强化的战斗体验: 用横向冲击墙把逼近的敌群整片推回去，形成短暂安全带
- 主要差异化维度: 范围 / 次数 / 特殊机制
- 为什么它不该只是原地圆圈范围: 核心是前方横推和压线，不是以自身为圆心炸退周围敌人

## 3. 核心行为

- 基础施放行为: 朝前方推出一面缓慢前移的震荡墙，接触敌人时持续顶退并造成多段命中
- 命中路径: 横向墙体前推
- 目标选择: 按当前面朝方向施放
- 是否有位移/牵引/击退/浮空/倒地: 命中时触发击退
- 玩家肉眼能看到的反馈: 前方出现一面由碎石和冲击纹构成的宽墙，贴脸推进并把敌人整排刮走

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级增加墙体宽度和推行持续时间，让清线更稳、更厚
- Max 质变: 震荡墙结束时在最远端炸出 3 道连续前冲的余波
- Max 为什么是质变而不是纯数值: 从单段横推变成横推 + 终点连续追压，清线节奏和空间控制方式都变化了

## 5. 配表映射

- description: 向前推出持续顶退敌人的震荡墙，升级增加宽度与持续时间，满级后末端追加3道连续余波
- effectType: damage
- effectValue: 38
- effectScaling: 16
- radius: 148
- duration: 1.8
- hitCount: 4
- targetingMode: type2
- upgradeTags: radius;duration
- upgradeValues: 14;0.25
- maxUpgradeTags: followupProjectileCount;followupDamageFactor
- maxUpgradeValues: 3;0.45
- upgradeSummary: 增加横推墙体宽度与持续时间
- maxUpgradeSummary: 墙体结束时向前连续冲出3道余波

## 6. 表现与反馈

- castTime: 0.18
- projectileSpeed: 220
- coneAngleDeg: 72
- projectileVisualType: charge
- impactShakeDuration: 110
- impactShakeIntensity: 0.0032
- abnormalType: knockback
- abnormalTriggerRate: 0.28
- abnormalShakeDuration: 130
- abnormalShakeIntensity: 0.0036
- color: f0c36a
- iconResourceId: icon_skill_iron_tide

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: Projectile 需要支持宽墙碰撞体与结束余波
- BattleScene 需要新增或修改的分支: 新增横推墙体推进、持续命中与终点三段余波逻辑
- SkillManager 需要新增或修改的钩子: 无
- SkillPickPanel 需要新增或修改的提示: 复用现有升级摘要与 Max 摘要显示

## 8. 验收方案

- 直达战斗链接: 接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 墙体推进是否真的形成“开路”而不是一闪而过
- 重点观察项2: 击退方向是否与墙体推进方向一致
- 重点观察项3: 满级余波是否能把终点外圈敌人继续压开
- 需要通过的检查: typecheck / build / 实机战斗观感

---

# 技能设计单

## 1. 基础信息

- 技能ID: skill_falling_star_nail
- 技能名: 坠星钉阵
- 技能池类型: common
- 绑定英雄ID:
- 绑定武器ID:
- 触发方式: auto_cd
- 技能类型: active
- 最大等级: 5

## 2. 战斗定位

- 目标职业定位: 通用中远程压点技，适合给所有职业补一手前方落点控制和断推进
- 想强化的战斗体验: 在前方敌群路径上连续钉下重型陨钉，把冲上来的敌人砸翻，制造节奏断点
- 主要差异化维度: 次数 / 命中路径 / 特殊机制
- 为什么它不该只是原地圆圈范围: 核心体验是前方连续多段落点追压，不是脚下或原地瞬爆

## 3. 核心行为

- 基础施放行为: 在前方扇形区域内按远近顺序连续落下重钉，对命中的敌人造成重摔并压倒
- 命中路径: 多段递进落点
- 目标选择: 自动锁定前方敌群区域
- 是否有位移/牵引/击退/浮空/倒地: 命中时触发倒地
- 玩家肉眼能看到的反馈: 地面先出现细长落点预警，随后重钉依次砸落，伴随沉重落地冲击和敌人扑倒

## 4. 升级结构

- Lv1-Lv4 / Lv1-Lv9 的渐进成长: 每级增加落钉次数和覆盖扇面，使前场连续压制更密集
- Max 质变: 最后一枚主钉落地后向两侧裂出 2 枚次级坠钉，形成收尾夹击
- Max 为什么是质变而不是纯数值: 从单向连续落点变成终段夹击封口，能明显改变尾段控场形状

## 5. 配表映射

- description: 在前方连续落下重型坠钉，升级增加落点次数与覆盖扇面，满级后最后一钉向两侧裂出2枚次级坠钉
- effectType: damage
- effectValue: 58
- effectScaling: 24
- radius: 260
- duration: 1.1
- hitCount: 4
- targetingMode: type1
- upgradeTags: hitCount;coneAngleDeg
- upgradeValues: 1;8
- maxUpgradeTags: splitProjectileCount;splitDamageFactor
- maxUpgradeValues: 2;0.65
- upgradeSummary: 增加落钉次数与前方覆盖扇面
- maxUpgradeSummary: 终段主钉向两侧裂出2枚次级坠钉

## 6. 表现与反馈

- castTime: 0.2
- projectileSpeed: 0
- coneAngleDeg: 54
- projectileVisualType: charge
- impactShakeDuration: 145
- impactShakeIntensity: 0.0038
- abnormalType: knockdown
- abnormalTriggerRate: 0.2
- abnormalShakeDuration: 165
- abnormalShakeIntensity: 0.0044
- color: c7d0dc
- iconResourceId: icon_skill_falling_star_nail

## 7. 运行时落点

- WeaponSystem / AttackRequest 是否需要扩展: 否
- Projectile / MeleeSwing 是否需要新参数: 可不扩 AttackRequest，但需要 BattleScene 支持多段落点与终段分裂钉
- BattleScene 需要新增或修改的分支: 新增连续落点调度、落地重击和终段侧裂逻辑
- SkillManager 需要新增或修改的钩子: 无
- SkillPickPanel 需要新增或修改的提示: 复用现有升级摘要与 Max 摘要显示

## 8. 验收方案

- 直达战斗链接: 接入后补到 docs/dev-battle-shortcuts.md
- 重点观察项1: 连续落点是否有明显的前后压迫节奏
- 重点观察项2: 倒地表现是否沉重、清晰，不像普通击退
- 重点观察项3: 满级侧裂坠钉是否能形成封口感
- 需要通过的检查: typecheck / build / 实机战斗观感