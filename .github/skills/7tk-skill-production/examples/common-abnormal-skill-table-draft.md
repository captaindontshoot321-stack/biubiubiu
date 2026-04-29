# Common Abnormal Skill Table Draft

下面这份草案直接对齐 Skill 表字段，便于后续直接录入或批量校对。主动异常 3 条和被动异常 3 条统一放在一张总表里。

```tsv
id	name	poolType	boundHeroId	boundWeaponId	triggerType	skillType	maxLevel	cooldown	description	effectType	effectValue	effectScaling	radius	duration	hitCount	targetingMode	upgradeTags	upgradeValues	maxUpgradeTags	maxUpgradeValues	upgradeSummary	maxUpgradeSummary	castTime	projectileSpeed	coneAngleDeg	projectileVisualType	impactShakeDuration	impactShakeIntensity	abnormalType	abnormalTriggerRate	abnormalShakeDuration	abnormalShakeIntensity	color	iconResourceId
skill_gale_lift	裂空升流	common			auto_cd	active	5	6.5	向前释放递进升流风刃，升级增加推进距离与裂段宽度，满级后末端分裂出2道追击风刃	damage	44	18	210	0.45	3	type2	radius;coneAngleDeg	24;4	splitProjectileCount;splitDamageFactor	2;0.55	增加升流推进距离与裂段覆盖宽度	末段分裂出2道斜向追击风刃	0.12	480	18	projectile	95	0.0024	float	0.22	110	0.0028	dff6ff	
skill_iron_tide	铁潮横推	common			auto_cd	active	5	7.5	向前推出持续顶退敌人的震荡墙，升级增加宽度与持续时间，满级后末端追加3道连续余波	damage	38	16	148	1.8	4	type2	radius;duration	14;0.25	followupProjectileCount;followupDamageFactor	3;0.45	增加横推墙体宽度与持续时间	墙体结束时向前连续冲出3道余波	0.18	220	72	charge	110	0.0032	knockback	0.28	130	0.0036	f0c36a	
skill_falling_star_nail	坠星钉阵	common			auto_cd	active	5	8.5	在前方连续落下重型坠钉，升级增加落点次数与覆盖扇面，满级后最后一钉向两侧裂出2枚次级坠钉	damage	58	24	260	1.1	4	type1	hitCount;coneAngleDeg	1;8	splitProjectileCount;splitDamageFactor	2;0.65	增加落钉次数与前方覆盖扇面	终段主钉向两侧裂出2枚次级坠钉	0.2	0	54	charge	145	0.0038	knockdown	0.2	165	0.0044	c7d0dc	
skill_sky_seal	凌空印记	common			passive	passive	5	0	浮空目标会被刻下印记，再次受击触发追击风刃，满级后追击会再跳向附近敌人	buff	0.12	0.08	120	1.2	1		markDuration;markDamageFactor	0.15;0.1	echoProjectileCount;echoDamageFactor	1;0.6	增加浮空印记持续时间与追击伤害	追击命中后再跳向附近1名敌人	0	420	0	projectile	70	0.0018		0	0	0	bfefff	
skill_repel_resonance	震退共振	common			passive	passive	5	0	击退目标会在路径上留下震痕冲刷敌人，满级后连锁击退会爆出回冲波	buff	0.1	0.08	90	0.3	1		shockwaveWidth;shockwaveLength	8;14	returnSweepCount;returnSweepDamageFactor	1;0.55	增加震痕长度与共振伤害	连锁击退时爆出1次回冲波	0	0	36	charge	80	0.0022		0	0	0	f8d07a	
skill_fall_harvest	倒地收割	common			passive	passive	5	0	倒地目标会在落点触发收割重斩，升级增加收割范围与伤害，满级后击杀再补一记追斩	buff	0.14	0.08	86	0.35	1		radius;followupDamageFactor	10;0.08	followupProjectileCount;followupDamageFactor	1;0.7	增加收割范围与收割伤害	收割击杀后向前补1记追斩	0	360	0	charge	95	0.0028		0	0	0	d8dde6	
```