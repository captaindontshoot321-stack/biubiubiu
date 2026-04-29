/**
 * 生成 Tent.xlsx 策划配置表
 *
 * Sheet 1: TentLevel — 帐篷等级、属性附加比例与升级金币消耗
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Tent.xlsx');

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

function getTentRatio(level: number): number {
  return Math.min(0.24, 0.04 + level * 0.01);
}

function getUpgradeGold(level: number): number {
  if (level >= 20) return 0;
  return 1000 + level * 600;
}

async function main() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('TentLevel');

  ws.addRow(['id', 'level', 'ratio', 'upgradeGold', 'note']);
  ws.addRow(['string', 'int', 'float', 'int', 'string']);
  ws.addRow(['ID', '帐篷等级', '属性附加比例', '升到下一级金币消耗', '备注']);

  const rows: Array<[string, number, number, number, string]> = [];
  for (let level = 1; level <= 20; level++) {
    rows.push([
      `tent_lv_${level}`,
      level,
      Number(getTentRatio(level).toFixed(2)),
      getUpgradeGold(level),
      level >= 20 ? '满级' : `Lv${level} -> Lv${level + 1}`,
    ]);
  }

  for (const row of rows) {
    ws.addRow(row);
  }

  [16, 10, 12, 16, 18].forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  style(ws, rows.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Tent.xlsx → ${OUTPUT}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
