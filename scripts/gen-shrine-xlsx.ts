import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Shrine.xlsx');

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
  const ws = wb.addWorksheet('ShrineLevel');

  ws.addRow(['id', 'level', 'faithCost', 'attackPct', 'hpPct', 'defensePct', 'rageGainPct', 'unlockAwakening', 'note']);
  ws.addRow(['string', 'int', 'int', 'float', 'float', 'float', 'float', 'boolean', 'string']);
  ws.addRow(['ID', '神像等级', '升级所需信仰值', '攻击百分比加成', '生命百分比加成', '防御百分比加成', '怒气获取加成', '是否解锁神性觉醒', '效果说明']);

  const rows = [
    ['1', 1, 20, 0.02, 0, 0, 0, false, '全英雄攻击力+2%'],
    ['2', 2, 50, 0, 0.03, 0, 0, false, '全英雄生命+3%'],
    ['3', 3, 100, 0, 0, 0, 0, false, '预留暴击率加成入口'],
    ['4', 4, 180, 0, 0, 0.05, 0, false, '全英雄防御+5%'],
    ['5', 5, 300, 0.03, 0, 0, 0, false, '补充攻击成长'],
    ['6', 6, 500, 0, 0.05, 0, 0, false, '补充生命成长'],
    ['7', 7, 800, 0, 0, 0, 0.10, false, '全英雄怒气获取+10%'],
    ['8', 8, 1200, 0.04, 0, 0.03, 0, false, '补充攻防成长'],
    ['9', 9, 1800, 0.08, 0, 0, 0, false, '全英雄攻击力+8%'],
    ['10', 10, 2500, 0, 0.10, 0, 0, true, '生命+10%并解锁觉醒入口'],
  ];

  for (const row of rows) ws.addRow(row);

  [10, 10, 14, 12, 12, 12, 12, 12, 28].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  style(ws, rows.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Shrine.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
