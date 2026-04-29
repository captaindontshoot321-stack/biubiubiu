import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Mercenary.xlsx');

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
  ws.views = [{ state: 'frozen', ySplit: 3, activeCell: 'A4' }];
}

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(OUTPUT);

  const existing = wb.getWorksheet('StarUpgrade');
  if (existing) {
    wb.removeWorksheet(existing.id);
  }

  const ws = wb.addWorksheet('StarUpgrade');
  ws.addRow(['id', 'starLevel', 'requiredDuplicates', 'goldCost', 'statBonusPct', 'grantRateBonus', 'cdReductionSec', 'extraAttackUnlocked', 'awakeningEligible', 'note']);
  ws.addRow(['string', 'int', 'int', 'int', 'float', 'float', 'int', 'boolean', 'boolean', 'string']);
  ws.addRow(['ID', '目标星级', '所需同名重复卡', '金币消耗', '属性总加成%', '异常赋予额外加成', 'CD减少秒数', '是否解锁额外攻击', '是否具备觉醒资格', '说明']);

  const rows = [
    ['merc_star_3', 3, 0, 0, 0, 0, 0, false, false, '初始星级'],
    ['merc_star_4', 4, 1, 3000, 0.10, 0.01, 0, false, false, '属性小幅提升'],
    ['merc_star_5', 5, 1, 6000, 0.25, 0.02, 5, false, false, '属性提升并缩短CD'],
    ['merc_star_6', 6, 1, 10000, 0.45, 0.03, 10, false, false, '进一步强化'],
    ['merc_star_7', 7, 2, 16000, 0.65, 0.05, 10, true, false, '解锁额外小型技能'],
    ['merc_star_8', 8, 2, 24000, 0.90, 0.06, 15, true, false, '高阶强化'],
    ['merc_star_9', 9, 3, 36000, 1.20, 0.08, 20, true, false, '接近满配'],
    ['merc_star_10', 10, 3, 52000, 1.55, 0.10, 25, true, true, '解锁觉醒资格'],
  ];

  for (const row of rows) ws.addRow(row);
  [16, 10, 12, 12, 12, 12, 10, 12, 12, 26].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  style(ws, rows.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Mercenary StarUpgrade → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
