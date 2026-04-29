/**
 * 生成 Bond.xlsx 策划配置表
 *
 * Sheet 1: Bond — 英雄羁绊条件与基础加成
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Bond.xlsx');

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
  const ws = wb.addWorksheet('Bond');

  ws.addRow([
    'id', 'heroId', 'name', 'requiredMercIds', 'requiredStars',
    'attackPct', 'hpPct', 'defensePct', 'unlockCondition', 'description',
  ]);
  ws.addRow([
    'string', 'string', 'string', 'string[]', 'int[]',
    'float', 'float', 'float', 'string', 'string',
  ]);
  ws.addRow([
    'ID', '对应英雄ID', '羁绊名称', '所需佣兵ID列表(;分隔)', '所需星级列表(;分隔)',
    '攻击力加成%', '生命值加成%', '防御力加成%', '解锁条件', '描述',
  ]);

  const rows = [
    ['bond_shadow_hound', 'hero_shadow_knight', '影牙协战', 'merc_hound_master', '3', 0.05, 0.06, 0.04, 'default', '暗影剑士与猎犬师结成默契，提升综合生存与输出'],
    ['bond_shadow_stone', 'hero_shadow_knight', '坚壁突进', 'merc_hound_master;merc_stone_thrower', '3;3', 0.03, 0.04, 0.06, 'default', '双佣兵协同推进，强化前线压制能力'],
    ['bond_abyss_wind', 'hero_abyss_mage', '风息法环', 'merc_wind_runner', '3', 0.06, 0.05, 0.03, 'clear_chapter_1', '深渊法师与风行者联动，增强法术爆发'],
    ['bond_abyss_stone', 'hero_abyss_mage', '雷陨共鸣', 'merc_wind_runner;merc_stone_thrower', '3;3', 0.04, 0.04, 0.04, 'clear_chapter_1', '双佣兵共鸣，提升持续压制能力'],
    ['bond_blood_stone', 'hero_blood_hunter', '猎石追袭', 'merc_stone_thrower', '3', 0.05, 0.05, 0.04, 'clear_chapter_2', '血族猎人与投石手配合，提升收割效率'],
    ['bond_blood_wind', 'hero_blood_hunter', '疾风猎幕', 'merc_wind_runner;merc_stone_thrower', '3;3', 0.04, 0.03, 0.05, 'clear_chapter_2', '高速机动与牵制结合，形成追猎节奏'],
  ];

  for (const row of rows) ws.addRow(row);

  [20, 20, 16, 30, 18, 12, 12, 12, 18, 34].forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  style(ws, rows.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Bond.xlsx → ${OUTPUT}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
