/**
 * 生成 Gem.xlsx 策划配置表
 *
 * Sheet 1: GemVariety   — 宝石品种（形状+属性）
 * Sheet 2: GemQuality   — 宝石品质等级（倍率）
 * Sheet 3: SetAffix     — 异种宝石套装词缀说明
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename2 = fileURLToPath(import.meta.url);
const __dirname2 = path.dirname(__filename2);
const OUTPUT = path.resolve(__dirname2, '..', 'data_excel', 'Gem.xlsx');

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

  // ═══ Sheet 1: GemVariety ═══
  const ws1 = wb.addWorksheet('GemVariety');

  ws1.addRow([
    'id', 'name', 'shape', 'statType', 'baseValue', 'statUnit', 'color',
  ]);
  ws1.addRow([
    'string', 'string', 'string', 'string', 'float', 'string', 'string',
  ]);
  ws1.addRow([
    'ID', '名称', '形状(triangle/diamond/pentagon/hexagon/circle)',
    '属性类型', '基础属性值(品质1.0x时)', '单位(flat/percent)', '颜色(hex)',
  ]);

  // 按 gem-system.yaml 和 stat-distribution.yaml 定义
  // 宝石投放：固定攻防生命/移速/经验/拾取/生命恢复/异常触发率
  const varieties = [
    // 三角孔 — 攻击类
    ['gem_flame',       '烈焰石',   'triangle', 'attack',        10,    'flat',    'ff4444'],
    ['gem_sharp',       '锋锐石',   'triangle', 'abnormalRate',  0.01,  'percent', 'ff8844'],
    // 四角孔 — 防御类
    ['gem_rock',        '磐石',     'diamond',  'defense',       8,     'flat',    '4488ff'],
    ['gem_life',        '生命石',   'diamond',  'hp',            50,    'flat',    '44ff44'],
    // 五角孔 — 功能类
    ['gem_wind',        '疾风石',   'pentagon', 'moveSpeed',     5,     'flat',    '88ddff'],
    ['gem_spirit',      '聚灵石',   'pentagon', 'expGain',       0.05,  'percent', 'dddd44'],
    ['gem_gravity',     '引力石',   'pentagon', 'pickupRange',   10,    'flat',    'aa44ff'],
    ['gem_spring',      '回春石',   'pentagon', 'hpRegen',       2,     'flat',    '44ff88'],
    // 六角孔 — 异常类
    ['gem_float',       '浮空石',   'hexagon',  'floatRate',     0.02,  'percent', 'cc88ff'],
    ['gem_knockback',   '击退石',   'hexagon',  'knockbackRate', 0.02,  'percent', 'ffaa44'],
    ['gem_quake',       '震地石',   'hexagon',  'knockdownRate', 0.02,  'percent', '888844'],
  ];

  for (const row of varieties) ws1.addRow(row);

  [18, 10, 12, 14, 10, 10, 10].forEach((w, i) => { ws1.getColumn(i + 1).width = w; });
  style(ws1, varieties.length);

  // ═══ Sheet 2: GemQuality ═══
  const ws2 = wb.addWorksheet('GemQuality');

  ws2.addRow([
    'id', 'name', 'colorName', 'multiplier', 'dropWeight',
  ]);
  ws2.addRow([
    'string', 'string', 'string', 'float', 'int',
  ]);
  ws2.addRow([
    'ID', '品质名', '颜色名', '属性倍率', '掉落权重',
  ]);

  const qualities = [
    ['quality_rough',     '粗糙', '白色', 1.0,  50],
    ['quality_common',    '普通', '绿色', 1.5,  30],
    ['quality_fine',      '精良', '蓝色', 2.2,  15],
    ['quality_excellent', '优秀', '紫色', 3.0,  4],
    ['quality_perfect',   '完美', '橙色', 4.0,  1],
    ['quality_legendary', '传说', '红色', 5.5,  0],  // 仅合成获得
  ];

  for (const row of qualities) ws2.addRow(row);

  [18, 8, 8, 10, 10].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });
  style(ws2, qualities.length);

  // ═══ Sheet 3: SetAffix ═══
  const ws3 = wb.addWorksheet('SetAffix');

  ws3.addRow([
    'id', 'name', 'color', 'effectLv2', 'effectLv5', 'effectLv8', 'effectLv12',
  ]);
  ws3.addRow([
    'string', 'string', 'string', 'string', 'string', 'string', 'string',
  ]);
  ws3.addRow([
    'ID', '套装名', '颜色(hex)', 'Lv2效果', 'Lv5效果', 'Lv8效果', 'Lv12效果',
  ]);

  const setAffixes = [
    ['berserker', '狂战者', 'ff6633', '普攻第5击触发冲击波', '冲击波范围翻倍并附带击退', '冲击波改为第3击触发', '冲击波附带1秒眩晕表现'],
    ['immortal', '不朽者', 'ffe27a', '致命伤免死1次/局', '触发后回复30%生命', '免死次数+1', '触发后3秒无敌'],
    ['windwalker', '风行者', '66ddff', '移动时留下伤害轨迹', '轨迹附带减速/击退表现', '轨迹伤害提升', '轨迹数量翻倍'],
    ['reaper', '收割者', 'c95cff', '怒气技击杀返还20怒气', '返还提升至35怒气', '击杀触发爆炸', '返还50怒气且爆炸翻倍'],
    ['reflector', '反噬者', '88ffaa', '受击15%概率反伤', '反伤触发率提升', '反伤时附带护体回复', '反伤触发爆裂'],
    ['splitter', '裂魂者', 'ff88dd', '击杀20%概率分裂弱敌', '概率提升至30%', '分裂时爆炸', '概率提升至50%且额外分裂'],
  ];

  for (const row of setAffixes) ws3.addRow(row);

  [16, 12, 10, 24, 24, 22, 24].forEach((w, i) => { ws3.getColumn(i + 1).width = w; });
  style(ws3, setAffixes.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Gem.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
