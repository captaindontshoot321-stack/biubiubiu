/**
 * 生成 Skill.xlsx 策划配置表
 *
 * Sheet 1: Skill — 3选1技能池（专属+公共）
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Skill.xlsx');

const HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } };
const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
const TYPE_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
const TYPE_FONT: Partial<ExcelJS.Font> = { size: 10 };
const COMMENT_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
const COMMENT_FONT: Partial<ExcelJS.Font> = { size: 10, color: { argb: 'FF666666' } };
const DATA_FONT: Partial<ExcelJS.Font> = { size: 10 };
const CENTER: Partial<ExcelJS.Alignment> = { horizontal: 'center', vertical: 'middle' };

function style(ws: ExcelJS.Worksheet, dataRows: number) {
  const r1 = ws.getRow(1); r1.height = 24; r1.eachCell({ includeEmpty: true }, c => { c.fill = HEADER_FILL; c.font = HEADER_FONT; c.alignment = CENTER; });
  const r2 = ws.getRow(2); r2.height = 24; r2.eachCell({ includeEmpty: true }, c => { c.fill = TYPE_FILL; c.font = TYPE_FONT; c.alignment = CENTER; });
  const r3 = ws.getRow(3); r3.height = 24; r3.eachCell({ includeEmpty: true }, c => { c.fill = COMMENT_FILL; c.font = COMMENT_FONT; c.alignment = CENTER; });
  for (let r = 4; r <= 3 + dataRows; r++) {
    const row = ws.getRow(r); row.height = 24;
    row.eachCell({ includeEmpty: true }, c => { c.font = DATA_FONT; c.alignment = CENTER; });
    ws.getCell(r, 1).font = { ...DATA_FONT, bold: true };
  }
  ws.views = [{ state: 'frozen', ySplit: 3, xSplit: 0, activeCell: 'A4' }];
}

async function main() {
  const wb = new ExcelJS.Workbook();

  const ws = wb.addWorksheet('Skill');

  ws.addRow([
    'id', 'name', 'poolType', 'boundHeroId', 'boundWeaponId', 'triggerType', 'skillType',
    'maxLevel', 'cooldown', 'description',
    'effectType', 'effectValue', 'effectScaling', 'radius', 'duration', 'hitCount', 'targetingMode',
    'upgradeTags', 'upgradeValues', 'maxUpgradeTags', 'maxUpgradeValues', 'upgradeSummary', 'maxUpgradeSummary',
    'chargeEnabled', 'castTime', 'projectileSpeed', 'coneAngleDeg', 'projectileVisualType', 'impactShakeDuration', 'impactShakeIntensity',
    'abnormalType', 'abnormalTriggerRate', 'abnormalShakeDuration', 'abnormalShakeIntensity',
    'color', 'iconResourceId',
  ]);
  ws.addRow([
    'string', 'string', 'string', 'string', 'string', 'string', 'string',
    'int', 'float', 'string',
    'string', 'float', 'float', 'int', 'float', 'int', 'string',
    'string[]', 'float[]', 'string[]', 'float[]', 'string', 'string',
    'int', 'float', 'float', 'int', 'string', 'int', 'float',
    'string', 'float', 'int', 'float',
    'string', 'string',
  ]);
  ws.addRow([
    'ID', '技能名', '池类型(common/exclusive/weapon/rage/enemy)', '绑定英雄ID(公共为空)', '绑定武器ID(非武器技能为空)', '触发方式(auto_cd/passive/weapon_attack/manual_rage/enemy_melee/enemy_ranged)', '技能类型(active/passive)',
    '最大等级(主动5,被动0=无限)', 'CD(秒,被动为0)', '描述',
    '效果类型(damage/buff/heal/aura)', '基础效果值', '每级成长值', '作用半径(px)', '持续时间(秒)', '命中次数/脉冲次数', '施放参数(type1=自动瞄准最近敌人,type2=按面朝方向施放,被动可留空)',
    '升级标签数组(以;分隔，如 radius;projectileCount)', '升级数值数组(与标签一一对应)', '满级标签数组(以;分隔)', '满级数值数组(与标签一一对应)', '升级阶段说明', '满级质变说明',
    '是否蓄力(1=等待CD时播放蓄力提示,0=不播放)', '施放前摇(秒)', '弹体速度(px/s,非弹体填0)', '扇形总角度(度,非扇形填0)', '弹体表现(projectile/beam/rapid/charge/enemy_projectile/enemy_magic)', '命中震屏时长(ms)', '命中震屏强度(0-1)',
    '触发异常类型(float/knockback/knockdown,无则留空)', '异常触发率(0-1)', '异常触发时屏震时长(ms)', '异常触发时屏震强度(0-1)',
    '颜色(hex)', '技能图标资源ID(引用ABFileConfig_Skill.id,可留空)',
  ]);

  const encodeList = (values: Array<string | number> | null | undefined): string => (values ?? []).map(value => `${value}`).join(';');

  const withEnemyParams = (
    row: (string | number)[],
    castTime: number = 0,
    projectileSpeed: number = 0,
    coneAngleDeg: number = 0,
    projectileVisualType: string = '',
    impactShakeDuration: number = 0,
    impactShakeIntensity: number = 0,
    upgradeTags: string[] = [],
    upgradeValues: number[] = [],
    maxUpgradeTags: string[] = [],
    maxUpgradeValues: number[] = [],
    upgradeSummary: string = '',
    maxUpgradeSummary: string = '',
    chargeEnabled: number = 0,
  ) => {
    const head = row.slice(0, 17);
    const tail = row.slice(17);
    return [
      ...head,
      encodeList(upgradeTags),
      encodeList(upgradeValues),
      encodeList(maxUpgradeTags),
      encodeList(maxUpgradeValues),
      upgradeSummary,
      maxUpgradeSummary,
      chargeEnabled,
      castTime,
      projectileSpeed,
      coneAngleDeg,
      projectileVisualType,
      impactShakeDuration,
      impactShakeIntensity,
      ...tail,
    ];
  };

  const skills = [
    withEnemyParams(['skill_power_aura', '力量光环', 'common', '', '', 'passive', 'passive', 5, 0, '攻击力提高，并在满级后每隔数次普攻释放短冲击波', 'buff', 0.1, 0.08, 0, 0, 1, '', '', 0, 0, 0, 'ff4444', 'icon_skill_power_aura'], 0, 0, 0, '', 0, 0, ['attackPulseInterval'], [1], ['attackPulseEvery'], [8], '逐级提高攻击加成', '满级后每第8次普攻释放短冲击波'),
    withEnemyParams(['skill_guardian_will', '守护意志', 'common', '', '', 'passive', 'passive', 5, 0, '防御力提高，满级后受击触发短促震退护体', 'buff', 0.1, 0.08, 0, 0, 1, '', '', 0, 0, 0, '4444ff', 'icon_skill_guardian_will'], 0, 0, 0, '', 0, 0, ['guardPulseRadius'], [1], ['guardShockwaveRadius','guardCooldownMs'], [90, 6000], '逐级提高防御加成', '满级后受击触发护体震退'),
    withEnemyParams(['skill_life_spring', '生命泉涌', 'common', '', '', 'passive', 'passive', 5, 0, '生命上限提高，满级后周期性释放回复脉冲', 'buff', 0.12, 0.1, 0, 0, 1, '', '', 0, 0, 0, '33cc99', 'icon_skill_life_spring'], 0, 0, 0, '', 0, 0, ['regenPulseInterval'], [1], ['regenPulseEvery','regenPulseHealFactor'], [12, 0.08], '逐级提高生命上限', '满级后每12秒释放一次回复脉冲'),
    withEnemyParams(['skill_fire_tornado', '烈焰龙卷', 'common', '', '', 'auto_cd', 'active', 5, 7, '释放向前推进的火龙卷，升级增加卷数与持续时间，满级后回卷一次', 'damage', 42, 18, 96, 2.2, 1, 'type2', 'knockback', 0.14, 90, 0.0028, 'ff7a18', 'icon_skill_fire_tornado'], 0.18, 300, 26, 'projectile', 100, 0.0026, ['projectileCount','duration'], [1, 0.35], ['returnSweepCount','returnSweepDamageFactor'], [1, 0.65], '增加火龙卷数量与停留时间', '火龙卷结束后沿原路径回卷一次'),
    withEnemyParams(['skill_frost_nova', '冰霜新星', 'common', '', '', 'auto_cd', 'active', 5, 6, '改为前方冰刺扇阵推进，满级时末端触发二次冰爆', 'damage', 50, 20, 150, 0, 5, 'type2', 'knockdown', 0.18, 120, 0.0035, '66ccff', 'icon_skill_frost_nova'], 0, 420, 62, 'projectile', 120, 0.0035, ['projectileCount','coneAngleDeg'], [1, 6], ['terminalBurstRadius','terminalBurstDamageFactor'], [84, 0.7], '增加冰刺排数与扇面宽度', '最远端触发二次冰爆'),
      withEnemyParams(['skill_healing_light', '治愈之光', 'common', '', '', 'auto_cd', 'active', 5, 8, '环绕圣光羽持续治疗，并对擦过的敌人造成浮空脉冲，满级时结束放射圣光针', 'heal', 0.06, 0.03, 108, 3, 2, '', 'float', 0.12, 0, 0, '88ff88', 'icon_skill_healing_light'], 0, 0, 0, '', 0, 0, ['orbitCount','hitCount'], [1, 1], ['burstProjectileCount','burstSpreadDeg','burstDamageFactor'], [8, 360, 0.35], '增加圣光羽数量与治疗脉冲次数', '结束时向外放射一圈圣光针'),
      withEnemyParams(['skill_gale_lift', '裂空升流', 'common', '', '', 'auto_cd', 'active', 5, 6.5, '向前释放递进升流风刃，升级增加推进距离与裂段宽度，满级后末端分裂出2道追击风刃', 'damage', 44, 18, 210, 0.45, 3, 'type2', 'float', 0.22, 110, 0.0028, 'dff6ff', ''], 0.12, 480, 18, 'projectile', 95, 0.0024, ['radius','coneAngleDeg'], [24, 4], ['splitProjectileCount','splitDamageFactor'], [2, 0.55], '增加升流推进距离与裂段覆盖宽度', '末段分裂出2道斜向追击风刃'),
      withEnemyParams(['skill_iron_tide', '铁潮横推', 'common', '', '', 'auto_cd', 'active', 5, 7.5, '向前推出持续顶退敌人的震荡墙，升级增加宽度与持续时间，满级后末端追加3道连续余波', 'damage', 38, 16, 148, 1.8, 4, 'type2', 'knockback', 0.28, 130, 0.0036, 'f0c36a', ''], 0.18, 220, 72, 'charge', 110, 0.0032, ['radius','duration'], [14, 0.25], ['followupProjectileCount','followupDamageFactor'], [3, 0.45], '增加横推墙体宽度与持续时间', '墙体结束时向前连续冲出3道余波'),
      withEnemyParams(['skill_falling_star_nail', '坠星钉阵', 'common', '', '', 'auto_cd', 'active', 5, 8.5, '在前方连续落下重型坠钉，升级增加落点次数与覆盖扇面，满级后最后一钉向两侧裂出2枚次级坠钉', 'damage', 58, 24, 260, 1.1, 4, 'type1', 'knockdown', 0.2, 165, 0.0044, 'c7d0dc', ''], 0.2, 0, 54, 'charge', 145, 0.0038, ['hitCount','coneAngleDeg'], [1, 8], ['splitProjectileCount','splitDamageFactor'], [2, 0.65], '增加落钉次数与前方覆盖扇面', '终段主钉向两侧裂出2枚次级坠钉'),
      withEnemyParams(['skill_sky_seal', '凌空印记', 'common', '', '', 'passive', 'passive', 5, 0, '浮空目标会被刻下印记，再次受击触发追击风刃，满级后追击会再跳向附近敌人', 'buff', 0.12, 0.08, 120, 1.2, 1, '', '', 0, 0, 0, 'bfefff', ''], 0, 420, 0, 'projectile', 70, 0.0018, ['markDuration','markDamageFactor'], [0.15, 0.1], ['echoProjectileCount','echoDamageFactor'], [1, 0.6], '增加浮空印记持续时间与追击伤害', '追击命中后再跳向附近1名敌人'),
      withEnemyParams(['skill_repel_resonance', '震退共振', 'common', '', '', 'passive', 'passive', 5, 0, '击退目标会在路径上留下震痕冲刷敌人，满级后连锁击退会爆出回冲波', 'buff', 0.1, 0.08, 90, 0.3, 1, '', '', 0, 0, 0, 'f8d07a', ''], 0, 0, 36, 'charge', 80, 0.0022, ['shockwaveWidth','shockwaveLength'], [8, 14], ['returnSweepCount','returnSweepDamageFactor'], [1, 0.55], '增加震痕长度与共振伤害', '连锁击退时爆出1次回冲波'),
      withEnemyParams(['skill_fall_harvest', '倒地收割', 'common', '', '', 'passive', 'passive', 5, 0, '倒地目标会在落点触发收割重斩，升级增加收割范围与伤害，满级后击杀再补一记追斩', 'buff', 0.14, 0.08, 86, 0.35, 1, '', '', 0, 0, 0, 'd8dde6', ''], 0, 360, 0, 'charge', 95, 0.0028, ['radius','followupDamageFactor'], [10, 0.08], ['followupProjectileCount','followupDamageFactor'], [1, 0.7], '增加收割范围与收割伤害', '收割击杀后向前补1记追斩'),
      withEnemyParams(['skill_shadow_dash', '影刃冲刺', 'exclusive', 'hero_shadow_knight', '', 'auto_cd', 'active', 5, 5, '向前冲刺切开路径，升级强化冲刺距离与路径宽度，满级后残影反斩一次', 'damage', 80, 30, 64, 0, 1, 'type2', 'knockback', 0.25, 0, 0, 'cc0000', 'icon_skill_shadow_dash'], 0, 0, 0, '', 120, 0.0025, ['radius','dashDistance'], [10, 18], ['returnSlashDamageFactor'], [0.75], '增加冲刺距离与路径宽度', '冲刺后残影沿原路径反斩一次'),
      withEnemyParams(['skill_blood_instinct', '嗜血本能', 'exclusive', 'hero_shadow_knight', '', 'passive', 'passive', 5, 0, '击杀回复生命，满级后连续击杀进入短时狂热', 'heal', 0.03, 0.01, 0, 0, 1, '', '', 0, 0, 0, 'aa0000', 'icon_skill_blood_instinct'], 0, 0, 0, '', 0, 0, ['killHealPct'], [1], ['berserkAttackSpeedMs','berserkDurationMs','berserkKillWindowMs'], [120, 2500, 1400], '逐级提高击杀回复比例', '满级后连续击杀触发狂热'),
      withEnemyParams(['skill_chain_lightning', '连锁闪电', 'exclusive', 'hero_abyss_mage', '', 'auto_cd', 'active', 5, 5, '闪电在多个目标间弹射，升级提高弹射数量和距离，满级时终点爆出短链', 'damage', 60, 25, 200, 0, 3, 'type1', 'float', 0.25, 0, 0, '9944ff', 'icon_skill_chain_lightning'], 0, 0, 0, '', 100, 0.0022, ['hitCount','radius'], [1, 28], ['splitProjectileCount','splitSearchRadius','splitDamageFactor'], [6, 130, 0.45], '增加弹射目标数与搜索半径', '最后目标向周围放出6道短链'),
      withEnemyParams(['skill_mana_resonance', '法力共鸣', 'exclusive', 'hero_abyss_mage', '', 'passive', 'passive', 5, 0, '提高技能伤害，满级后每隔数次主动技能追加追击法弹', 'buff', 0.08, 0.06, 0, 0, 1, '', '', 0, 0, 0, '7722cc', 'icon_skill_mana_resonance'], 0, 0, 0, '', 0, 0, ['skillDamagePct'], [1], ['echoProjectileCount','echoTriggerEvery','echoDamageFactor'], [2, 3, 0.55], '逐级提高技能伤害', '满级后每第3次主动技能追加2枚追击法弹'),
      withEnemyParams(['skill_multi_shot', '多重射击', 'exclusive', 'hero_blood_hunter', '', 'auto_cd', 'active', 5, 4, '向前方连射扇形箭幕，升级增加箭数与扇面，满级追加贯穿重箭', 'damage', 25, 12, 250, 0, 5, 'type2', 'knockdown', 0.25, 90, 0.0028, '22cc44', 'icon_skill_multi_shot'], 0, 460, 68, 'rapid', 80, 0.002, ['projectileCount','coneAngleDeg'], [1, 6], ['followupProjectileCount','followupDamageFactor','followupPierce'], [1, 1.25, 1], '增加箭数与扇面宽度', '扇射结束后追加1支贯穿重箭'),
      withEnemyParams(['skill_lethal_precision', '致命精准', 'exclusive', 'hero_blood_hunter', '', 'passive', 'passive', 5, 0, '提高暴击率，满级后暴击击杀补射贯穿血箭', 'buff', 0.05, 0.04, 0, 0, 1, '', '', 0, 0, 0, '00aa22', 'icon_skill_lethal_precision'], 0, 0, 0, '', 0, 0, ['critPct'], [1], ['critKillArrowCount','critKillArrowDamageFactor','critKillArrowPierce'], [1, 0.85, 1], '逐级提高暴击率', '满级后暴击击杀补射贯穿血箭'),
      withEnemyParams(['skill_weapon_sword_shield', '劈砍技', 'weapon', '', 'weapon_sword_shield', 'weapon_attack', 'active', 10, 0.5, '向前斩出两道交叉刀光，升级扩大斩击覆盖并缩短冷却时间，满级后变为极速二连交叉斩', 'damage', 1.0, 0.12, 80, 0, 1, 'type2', 'knockback', 0.07, 0, 0, 'f1c40f', 'icon_skill_weapon_sword_shield'], 0, 0, 104, '', 60, 0.0015, ['radius','meleeArcDeg','attackIntervalMs'], [8, 4, 50], ['comboHits','comboIntervalMs'], [2, 120], '每级扩大交叉刀光覆盖范围，并缩短0.05秒冷却时间', '满级后每次普攻变为极速二连交叉斩', 0),
        withEnemyParams(['skill_weapon_greatsword', '重砸技', 'weapon', '', 'weapon_greatsword', 'weapon_attack', 'active', 10, 2, '重剑蓄力下劈并震裂地面，初始覆盖更远但角度更收束，升级继续扩大冲击距离并缩短蓄力时间，满级后追加二段裂地', 'damage', 1.15, 0.14, 138, 0, 1, 'type2', 'knockdown', 0.1, 120, 0.0032, 'c98b2c', 'icon_skill_weapon_greatsword'], 0, 0, 67, 'charge', 130, 0.0032, ['radius','shockwaveWidth','attackIntervalMs'], [10, 6, 200], ['aftershockHits','aftershockDamageFactor'], [1, 0.7], '每级提高重砸距离与震波宽度，并缩短0.2秒蓄力时间', '满级后落点向前再裂出一道地波', 1),
      withEnemyParams(['skill_weapon_staff', '奥术弹', 'weapon', '', 'weapon_staff', 'weapon_attack', 'active', 10, 0, '追踪奥术弹命中后爆炸，升级扩大爆炸范围，满级后爆炸后射出6枚不爆炸子弹', 'damage', 0.96, 0.1, 70, 0, 1, 'type1', 'float', 0.05, 0, 0, '8d5bff', 'icon_skill_weapon_staff'], 0, 380, 0, 'projectile', 70, 0.0018, ['radius','blastRadius'], [6, 6], ['childProjectileCount','childProjectileDamageFactor','childProjectileExplode'], [6, 0.45, 0], '每级扩大爆炸半径', '爆炸后向周围射出6枚不爆炸奥术碎弹'),
      withEnemyParams(['skill_weapon_tome', '元素链', 'weapon', '', 'weapon_tome', 'weapon_attack', 'active', 10, 0, '释放持续穿透的元素光束，升级提高长度与束宽，满级时末端分叉短束', 'damage', 1.02, 0.1, 220, 0, 1, 'type2', 'float', 0.08, 0, 0, '37b6ff', 'icon_skill_weapon_tome'], 0.02, 0, 0, 'beam', 90, 0.002, ['beamLength','beamWidth'], [20, 4], ['forkBeamCount','forkBeamAngleDeg','forkBeamDamageFactor'], [2, 24, 0.6], '每级提高光束长度与宽度', '光束末端分出2道短束追击'),
      withEnemyParams(['skill_weapon_crossbow', '连射', 'weapon', '', 'weapon_crossbow', 'weapon_attack', 'active', 10, 0, '改为穿透直线箭矢，升级强化出手节奏，满级同时射出3支偏转箭', 'damage', 0.88, 0.08, 260, 0, 1, 'type1', 'knockback', 0.04, 0, 0, '5fd068', 'icon_skill_weapon_crossbow'], 0, 560, 0, 'rapid', 55, 0.0013, ['attackIntervalMs'], [18], ['sideProjectileCount','sideProjectileAngleDeg','pierceCount'], [2, 15, 1], '每级缩短普攻间隔', '满级时同时射出3支带偏转角的贯穿箭'),
      withEnemyParams(['skill_weapon_longbow', '蓄力射', 'weapon', '', 'weapon_longbow', 'weapon_attack', 'active', 10, 0, '自动蓄力射出高伤穿透箭，升级增加穿透距离与蓄力爆发，满级后命中分裂侧箭', 'damage', 1.28, 0.12, 320, 0, 1, 'type1', 'knockdown', 0.09, 100, 0.0028, 'f0d36a', 'icon_skill_weapon_longbow'], 0.1, 520, 0, 'charge', 110, 0.0024, ['pierceDistance','chargeDamageFactor'], [24, 0.08], ['splitProjectileCount','splitProjectileAngleDeg','splitDamageFactor'], [2, 20, 0.55], '每级提高穿透距离与蓄力伤害', '满级后主箭命中时分裂出2支侧箭'),
      withEnemyParams(['rage_sword_storm', '剑气风暴', 'rage', 'hero_shadow_knight', '', 'manual_rage', 'active', 1, 0, '以自身为中心高速旋斩，结束时向外爆发一圈远斩', 'damage', 82, 0, 118, 2.6, 7, 'type1', 'knockback', 1, 120, 0.0034, 'e67e22', 'icon_skill_rage_sword_storm'], 0, 0, 0, '', 150, 0.0036, null, null, ['finisherSlashRadius','finisherSlashDamageFactor'], [180, 0.85], '', '结束时向外爆发一圈远斩'),
      withEnemyParams(['rage_meteor_rain', '陨石天降', 'rage', 'hero_abyss_mage', '', 'manual_rage', 'active', 1, 0, '陨石连续轰炸屏幕，最后在中央追加一次星爆散射', 'damage', 88, 0, 96, 2.4, 8, 'type1', 'knockdown', 1, 150, 0.0038, 'ff8c42', 'icon_skill_rage_meteor_rain'], 0, 0, 0, '', 170, 0.004, null, null, ['starburstProjectileCount','starburstDamageFactor'], [6, 0.6], '', '最后在中央追加一次星爆散射'),
      withEnemyParams(['rage_arrow_rain', '血之箭雨', 'rage', 'hero_blood_hunter', '', 'manual_rage', 'active', 1, 0, '多段箭雨覆盖全屏，结束时追加3支贯穿血箭', 'damage', 70, 0, 90, 2, 10, 'type1', 'float', 1, 120, 0.003, 'c0392b', 'icon_skill_rage_arrow_rain'], 0, 0, 0, '', 120, 0.003, null, null, ['followupProjectileCount','followupDamageFactor','followupPierce'], [3, 0.85, 1], '', '结束时追加3支贯穿血箭'),
    withEnemyParams(['skill_enemy_melee_basic', '敌方扑击', 'enemy', '', '', 'enemy_melee', 'active', 1, 1.45, '基础敌方近战扑击', 'damage', 1.0, 0, 88, 0, 1, 'type2', '', 0, 0, 0, 'd9d3c7', ''], 0.22, 0, 72, '', 70, 0.0016),
    withEnemyParams(['skill_enemy_melee_knockback', '敌方震退击', 'enemy', '', '', 'enemy_melee', 'active', 1, 1.6, '带击退效果的近战重拍', 'damage', 1.06, 0, 96, 0, 1, 'type2', 'knockback', 0.12, 90, 0.0022, 'cda26e', ''], 0.28, 0, 82, '', 95, 0.0024),
    withEnemyParams(['skill_enemy_melee_knockdown', '敌方重压击', 'enemy', '', '', 'enemy_melee', 'active', 1, 1.75, '带倒地效果的近战重压', 'damage', 1.12, 0, 102, 0, 1, 'type2', 'knockdown', 0.15, 120, 0.0028, 'b88c62', ''], 0.34, 0, 86, '', 105, 0.0028),
    withEnemyParams(['skill_enemy_melee_float', '敌方上挑击', 'enemy', '', '', 'enemy_melee', 'active', 1, 1.55, '命中后有概率将目标短暂浮空', 'damage', 0.96, 0, 84, 0, 1, 'type2', 'float', 0.12, 80, 0.0018, 'bfb8ff', ''], 0.24, 0, 68, '', 90, 0.0018),
    withEnemyParams(['skill_enemy_melee_elite_cleave', '精英横斩', 'enemy', '', '', 'enemy_melee', 'active', 1, 1.95, '精英近战单位使用的宽扇形横斩', 'damage', 1.18, 0, 126, 0, 1, 'type2', 'knockback', 0.18, 110, 0.003, 'e1b87c', ''], 0.4, 0, 118, '', 120, 0.0032),
    withEnemyParams(['skill_enemy_melee_elite_float', '精英法刃', 'enemy', '', '', 'enemy_melee', 'active', 1, 1.85, '精英法系单位使用的近身法刃，上挑概率更高', 'damage', 1.08, 0, 108, 0, 1, 'type2', 'float', 0.2, 100, 0.0024, 'caa8ff', ''], 0.32, 0, 94, '', 110, 0.0026),
    withEnemyParams(['skill_enemy_melee_bone_dragon_sweep', '骨龙尾扫', 'enemy', '', '', 'enemy_melee', 'active', 1, 2.3, '骨龙使用的宽范围尾扫，前摇更稳、覆盖更远，偏重横向压制与击退', 'damage', 1.28, 0, 172, 0, 1, 'type2', 'knockback', 0.18, 0, 0, 'f3d2a2', ''], 0.5, 0, 154, '', 165, 0.004),
    withEnemyParams(['skill_enemy_melee_forest_king_crush', '森王践踏', 'enemy', '', '', 'enemy_melee', 'active', 1, 2.6, '森林之王使用的厚重压制重击，前摇更长、落点更扎实，命中更容易倒地', 'damage', 1.36, 0, 152, 0, 1, 'type2', 'knockdown', 0.24, 160, 0.0038, '8fbf4a', ''], 0.68, 0, 114, '', 220, 0.0054),
    withEnemyParams(['skill_enemy_melee_flame_dragon_burst', '炎龙爆炎爪', 'enemy', '', '', 'enemy_melee', 'active', 1, 2.15, '炎龙使用的高压扇形爆炎爪击，仍保持短前摇，但预警和扑击距离更一致', 'damage', 1.48, 0, 162, 0, 1, 'type2', 'knockdown', 0.22, 130, 0.004, 'ff5a2f', ''], 0.42, 0, 128, '', 230, 0.0058),
    withEnemyParams(['skill_enemy_ranged_arrow', '骨箭', 'enemy', '', '', 'enemy_ranged', 'active', 1, 1.35, '基础远程箭矢普攻', 'damage', 1.0, 0, 290, 0, 1, 'type1', '', 0, 0, 0, 'd8d8d8', ''], 0, 360, 0, 'enemy_projectile', 60, 0.0016),
    withEnemyParams(['skill_enemy_ranged_spirit', '幽魂弹', 'enemy', '', '', 'enemy_ranged', 'active', 1, 1.7, '带浮空概率的灵体弹', 'damage', 1.0, 0, 220, 0, 1, 'type1', 'float', 0.05, 0, 0, 'c77dff', ''], 0.08, 230, 0, 'enemy_magic', 70, 0.0018),
    withEnemyParams(['skill_enemy_ranged_arcane', '亡灵飞弹', 'enemy', '', '', 'enemy_ranged', 'active', 1, 1.75, '法系精英使用的远程法弹', 'damage', 1.08, 0, 340, 0, 1, 'type1', 'float', 0.12, 0, 0, 'd86bff', ''], 0.12, 280, 0, 'enemy_magic', 85, 0.0022),
    withEnemyParams(['skill_enemy_ranged_demon_fire', '魔焰弹', 'enemy', '', '', 'enemy_ranged', 'active', 1, 1.65, '恶魔系精英使用的击退火弹', 'damage', 1.1, 0, 360, 0, 1, 'type1', 'knockback', 0.08, 0, 0, 'ff5a36', ''], 0.1, 340, 0, 'enemy_magic', 95, 0.0024),
    withEnemyParams(['skill_enemy_ranged_bone_dragon_breath', '骨龙吐息', 'enemy', '', '', 'enemy_ranged', 'active', 1, 3.05, '骨龙喷吐高速骨息弹，读条更清晰，偏远程压制与击退', 'damage', 1.22, 0, 448, 0, 1, 'type1', 'knockback', 0.14, 0, 0, 'e6d7bf', ''], 0.24, 450, 0, 'enemy_projectile', 120, 0.003),
    withEnemyParams(['skill_enemy_ranged_forest_king_seed_burst', '森王裂种', 'enemy', '', '', 'enemy_ranged', 'active', 1, 3.35, '森林之王投出爆裂种子，读条更重，适合中距离压迫与倒地追击', 'damage', 1.18, 0, 332, 0, 1, 'type1', 'knockdown', 0.18, 140, 0.0032, '8cbf3f', ''], 0.32, 240, 0, 'enemy_magic', 145, 0.0036),
    withEnemyParams(['skill_enemy_ranged_flame_dragon_fireball', '炎龙爆炎弹', 'enemy', '', '', 'enemy_ranged', 'active', 1, 2.55, '炎龙发射高伤爆炎弹，短读条突袭，但射程略收紧避免越屏压制', 'damage', 1.34, 0, 412, 0, 1, 'type1', 'knockdown', 0.16, 135, 0.0036, 'ff5b2f', ''], 0.18, 400, 0, 'enemy_magic', 165, 0.0042),
  ];

  for (const row of skills) ws.addRow(row);

  [24, 14, 16, 18, 20, 24, 10, 8, 8, 34, 12, 12, 12, 10, 10, 12, 22, 12, 14, 14, 18, 14, 14, 18, 16, 14, 16, 16, 24, 22, 24, 22, 26, 26, 12, 22].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  style(ws, skills.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Skill.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
