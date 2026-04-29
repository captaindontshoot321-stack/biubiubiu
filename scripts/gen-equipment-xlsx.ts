/**
 * 生成 Equipment.xlsx 策划配置表
 *
 * Sheet 1: Slot        — 装备栏位定义（5栏）
 * Sheet 2: QualityTier — 品质分级（主属性数值区间）
 * Sheet 3: SubStatPool — 副属性池
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Equipment.xlsx');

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

  // ═══ Sheet 1: Slot ═══
  const ws1 = wb.addWorksheet('Slot');
  ws1.addRow(['id', 'name', 'mainStatType', 'icon']);
  ws1.addRow(['string', 'string', 'string', 'string']);
  ws1.addRow(['ID', '栏位名', '主属性类型(hp/defense/moveSpeed/attack)', '图标key']);

  const slots = [
    ['slot_helmet',    '头盔', 'hp',        'icon_helmet'],
    ['slot_chest',     '胸甲', 'defense',   'icon_chest'],
    ['slot_pants',     '护腿', 'hp',        'icon_pants'],
    ['slot_boots',     '鞋子', 'moveSpeed', 'icon_boots'],
    ['slot_accessory', '饰品', 'attack',    'icon_accessory'],
  ];
  for (const row of slots) ws1.addRow(row);

  [16, 10, 16, 14].forEach((w, i) => { ws1.getColumn(i + 1).width = w; });
  style(ws1, slots.length);

  // ═══ Sheet 2: QualityTier ═══
  const ws2 = wb.addWorksheet('QualityTier');
  ws2.addRow(['id', 'name', 'color', 'mainStatMultiplier', 'subStatCount', 'dropWeight']);
  ws2.addRow(['string', 'string', 'string', 'float', 'int', 'int']);
  ws2.addRow(['ID', '品质名', '颜色(hex)', '主属性倍率', '副属性条数上限', '掉落权重']);

  // 主属性基础值: helmet hp=50, chest def=30, pants hp=50, boots spd=10, accessory atk=20
  // 倍率: white×1.0, green×1.5, blue×2.5, purple×4.0, orange×6.0
  const qualities = [
    ['quality_white',  '白色', 'cccccc', 1.0, 0, 50],
    ['quality_green',  '绿色', '44cc44', 1.5, 1, 30],
    ['quality_blue',   '蓝色', '4488ff', 2.5, 1, 15],
    ['quality_purple', '紫色', 'cc44ff', 4.0, 2,  4],
    ['quality_orange', '橙色', 'ff8800', 6.0, 2,  1],
  ];
  for (const row of qualities) ws2.addRow(row);

  [16, 10, 10, 16, 14, 12].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });
  style(ws2, qualities.length);

  // ═══ Sheet 3: SubStatPool ═══
  const ws3 = wb.addWorksheet('SubStatPool');
  ws3.addRow(['id', 'name', 'statKey', 'isPercent', 'minValue', 'maxValue']);
  ws3.addRow(['string', 'string', 'string', 'boolean', 'float', 'float']);
  ws3.addRow(['ID', '副属性名', '属性key', '是否百分比', '最小值', '最大值']);

  const subStats = [
    ['sub_attack_pct',   '攻击力%',   'attack',  true, 0.02, 0.10],
    ['sub_defense_pct',  '防御力%',   'defense', true, 0.02, 0.10],
    ['sub_hp_pct',       '生命值%',   'hp',      true, 0.03, 0.12],
    ['sub_dmg_reduce',   '伤害减免%', 'damageReduction', true, 0.01, 0.06],
    ['sub_cd_reduce',    'CD缩减%',   'cdReduction',     true, 0.02, 0.08],
  ];
  for (const row of subStats) ws3.addRow(row);

  [16, 12, 16, 10, 10, 10].forEach((w, i) => { ws3.getColumn(i + 1).width = w; });
  style(ws3, subStats.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Equipment.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
