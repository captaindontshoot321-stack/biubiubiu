/**
 * 生成 Weapon.xlsx 策划配置表
 *
 * Sheet 1: Weapon — 武器基础数据（6把武器）
 * Sheet 2: WeaponStar — 升星数据
 * Sheet 3: AffixPool — 洗炼词缀池
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Weapon.xlsx');

// ── 样式 ──
const HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } };
const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
const TYPE_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
const TYPE_FONT: Partial<ExcelJS.Font> = { size: 10 };
const COMMENT_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
const COMMENT_FONT: Partial<ExcelJS.Font> = { size: 10, color: { argb: 'FF666666' } };
const DATA_FONT: Partial<ExcelJS.Font> = { size: 10 };
const CENTER: Partial<ExcelJS.Alignment> = { horizontal: 'center', vertical: 'middle' };

function applyRowStyle(row: ExcelJS.Row, fill: ExcelJS.Fill, font: Partial<ExcelJS.Font>) {
  row.height = 24;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = fill;
    cell.font = font;
    cell.alignment = CENTER;
  });
}

async function main() {
  const wb = new ExcelJS.Workbook();

  // ═══════════════════════════════════════════════════
  // Sheet 1: Weapon
  // ═══════════════════════════════════════════════════
  const ws = wb.addWorksheet('Weapon');

  const fields = [
    'id', 'name', 'job', 'attackType', 'rangeType',
    'skillId',
    'skillName', 'skillDesc',
    'baseAttackMultiplier', 'attackSpeed', 'attackRange',
    'projectileCount', 'projectileSpeed', 'projectilePierce',
    'aoeRadius',
  ];
  ws.addRow(fields);

  const types = [
    'string', 'string', 'string', 'string', 'string',
    'string',
    'string', 'string',
    'float', 'float', 'int',
    'int', 'int', 'boolean',
    'int',
  ];
  ws.addRow(types);

  const comments = [
    'ID', '武器名', '绑定职业', '攻击类型(slash/projectile/beam/rapid/charge)', '射程类型(melee/ranged)',
    '普攻技能ID(引用Skill.id)',
    '普攻技能名', '普攻描述',
    '伤害倍率', '攻击间隔(ms)', '攻击范围(px)',
    '每次弹体数', '弹体速度(px/s)', '是否穿透',
    'AOE半径(px,0=无)',
  ];
  ws.addRow(comments);

  // 6把武器数据
  const weapons = [
    // 战士 — 剑盾: 中扇形挥砍
    [
      'weapon_sword_shield', '剑盾', 'warrior', 'slash', 'melee',
      'skill_weapon_sword_shield',
      '劈砍技', '前方中扇形连续挥砍，7%概率击退',
      1.0, 600, 80,
      1, 0, false,
      60,
    ],
    // 战士 — 大剑: 慢速重击+小范围震地
    [
      'weapon_greatsword', '大剑', 'warrior', 'slash', 'melee',
      'skill_weapon_greatsword',
      '重砸技', '前方小范围重击，14%概率触发重击倒地并震屏',
      1.8, 1200, 90,
      1, 0, false,
      50,
    ],
    // 法师 — 法杖: 追踪暗影弹
    [
      'weapon_staff', '法杖', 'mage', 'projectile', 'ranged',
      'skill_weapon_staff',
      '奥术弹', '发射追踪暗影弹，命中后小范围爆炸，10%概率浮空',
      1.2, 800, 300,
      1, 400, false,
      40,
    ],
    // 法师 — 法书: 穿透光束
    [
      'weapon_tome', '法书', 'mage', 'beam', 'ranged',
      'skill_weapon_tome',
      '元素链', '发射穿透光束贯穿直线所有敌人，8%概率击退',
      1.5, 1100, 350,
      1, 500, true,
      0,
    ],
    // 射手 — 十字弩: 高频单体
    [
      'weapon_crossbow', '十字弩', 'ranger', 'rapid', 'ranged',
      'skill_weapon_crossbow',
      '连射', '高频单体箭矢，攻速快，4%概率短促击退',
      0.5, 300, 280,
      1, 600, false,
      0,
    ],
    // 射手 — 长弓: 蓄力穿透
    [
      'weapon_longbow', '长弓', 'ranger', 'charge', 'ranged',
      'skill_weapon_longbow',
      '蓄力射', '自动蓄力穿透箭矢，11%概率将敌人击倒',
      2.2, 1500, 400,
      1, 700, true,
      0,
    ],
  ];

  for (const row of weapons) {
    ws.addRow(row);
  }

  // 列宽
  const colWidths = [24, 10, 10, 14, 10, 24, 10, 36, 14, 12, 12, 12, 12, 10, 12];
  colWidths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  // 样式
  applyRowStyle(ws.getRow(1), HEADER_FILL, HEADER_FONT);
  applyRowStyle(ws.getRow(2), TYPE_FILL, TYPE_FONT);
  applyRowStyle(ws.getRow(3), COMMENT_FILL, COMMENT_FONT);
  for (let r = 4; r <= 9; r++) {
    const row = ws.getRow(r);
    row.height = 24;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = DATA_FONT;
      cell.alignment = CENTER;
    });
    ws.getCell(r, 1).font = { ...DATA_FONT, bold: true };
  }
  ws.views = [{ state: 'frozen', ySplit: 3, xSplit: 0, activeCell: 'A4' }];

  // ═══════════════════════════════════════════════════
  // Sheet 2: WeaponStar — 武器升星数据（1-10星，通用）
  // ═══════════════════════════════════════════════════
  const ws2 = wb.addWorksheet('WeaponStar');

  ws2.addRow([
    'id', 'starLevel', 'attackRangeBonus', 'attackSpeedReduction',
    'rageGainBonus', 'moveSpeedBonus', 'targetCountBonus',
    'costSameWeapon', 'costStarStone', 'isKeyStar', 'keyStarDesc',
  ]);
  ws2.addRow([
    'string', 'int', 'int', 'int',
    'int', 'int', 'int',
    'int', 'int', 'boolean', 'string',
  ]);
  ws2.addRow([
    'ID', '星级', '攻击范围+', '攻击间隔减少(ms)',
    '怒气获取+', '移速+', '普攻目标数+',
    '需要同名武器数', '需要升星石数', '是否关键星级', '关键星级描述',
  ]);

  // 按 weapon-system.yaml 定义的升星消耗和效果
  const stars = [
    ['star_1',  1,  0,   0,   0,  0, 0,  0,  0,   false, ''],
    ['star_2',  2,  5,   10,  1,  2, 0,  1,  20,  false, ''],
    ['star_3',  3,  10,  20,  2,  4, 0,  1,  40,  false, ''],
    ['star_4',  4,  15,  30,  3,  6, 1,  1,  80,  true,  '解锁普攻附加效果'],
    ['star_5',  5,  20,  40,  4,  8, 0,  2,  120, false, ''],
    ['star_6',  6,  25,  50,  5, 10, 0,  2,  180, false, ''],
    ['star_7',  7,  35,  70,  7, 14, 1,  2,  260, true,  '解锁额外普攻逻辑'],
    ['star_8',  8,  40,  80,  8, 16, 0,  3,  360, false, ''],
    ['star_9',  9,  50, 100, 10, 20, 0,  3,  500, false, ''],
    ['star_10', 10, 60, 120, 12, 24, 1,  3,  700, true,  '解锁觉醒资格+最终普攻强化'],
  ];

  for (const row of stars) ws2.addRow(row);

  [10, 8, 14, 18, 12, 10, 14, 16, 14, 12, 28].forEach((w, i) => {
    ws2.getColumn(i + 1).width = w;
  });

  // 样式
  applyRowStyle(ws2.getRow(1), HEADER_FILL, HEADER_FONT);
  applyRowStyle(ws2.getRow(2), TYPE_FILL, TYPE_FONT);
  applyRowStyle(ws2.getRow(3), COMMENT_FILL, COMMENT_FONT);
  for (let r = 4; r <= 3 + stars.length; r++) {
    const row = ws2.getRow(r);
    row.height = 24;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = DATA_FONT;
      cell.alignment = CENTER;
    });
    ws2.getCell(r, 1).font = { ...DATA_FONT, bold: true };
  }
  ws2.views = [{ state: 'frozen', ySplit: 3, xSplit: 0, activeCell: 'A4' }];

  // ═══════════════════════════════════════════════════
  // Sheet 3: AffixPool — 武器洗炼词缀池
  // ═══════════════════════════════════════════════════
  const ws3 = wb.addWorksheet('AffixPool');

  ws3.addRow([
    'id', 'name', 'statType', 'quality', 'minValue', 'maxValue', 'weight', 'description',
  ]);
  ws3.addRow([
    'string', 'string', 'string', 'string', 'float', 'float', 'int', 'string',
  ]);
  ws3.addRow([
    'ID', '词缀名称', '属性类型', '品质', '最小值', '最大值', '权重', '说明',
  ]);

  const affixes = [
    ['affix_attack_flat_white', '攻击 +', 'attack_flat', 'white', 10, 25, 30, '固定攻击力提升'],
    ['affix_attack_flat_green', '攻击 +', 'attack_flat', 'green', 26, 45, 24, '固定攻击力提升'],
    ['affix_attack_flat_blue', '攻击 +', 'attack_flat', 'blue', 46, 65, 18, '固定攻击力提升'],
    ['affix_attack_flat_purple', '攻击 +', 'attack_flat', 'purple', 66, 85, 10, '固定攻击力提升'],
    ['affix_attack_flat_orange', '攻击 +', 'attack_flat', 'orange', 86, 100, 4, '固定攻击力提升'],
    ['affix_crit_rate', '暴击率', 'crit_rate', 'blue', 0.02, 0.08, 16, '后续战斗结算扩展字段'],
    ['affix_crit_damage', '暴伤', 'crit_damage', 'purple', 0.08, 0.24, 12, '后续战斗结算扩展字段'],
    ['affix_skill_damage', '技能增伤', 'skill_damage', 'purple', 0.05, 0.18, 12, '后续战斗结算扩展字段'],
    ['affix_abnormal_trigger', '异常触发', 'abnormal_trigger', 'blue', 0.01, 0.06, 14, '后续异常概率扩展字段'],
  ];

  for (const row of affixes) ws3.addRow(row);

  [24, 16, 18, 10, 12, 12, 10, 28].forEach((w, i) => {
    ws3.getColumn(i + 1).width = w;
  });

  applyRowStyle(ws3.getRow(1), HEADER_FILL, HEADER_FONT);
  applyRowStyle(ws3.getRow(2), TYPE_FILL, TYPE_FONT);
  applyRowStyle(ws3.getRow(3), COMMENT_FILL, COMMENT_FONT);
  for (let r = 4; r <= 3 + affixes.length; r++) {
    const row = ws3.getRow(r);
    row.height = 24;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = DATA_FONT;
      cell.alignment = CENTER;
    });
    ws3.getCell(r, 1).font = { ...DATA_FONT, bold: true };
  }
  ws3.views = [{ state: 'frozen', ySplit: 3, xSplit: 0, activeCell: 'A4' }];

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Weapon.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
