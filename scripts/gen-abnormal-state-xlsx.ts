/**
 * 生成 AbnormalState.xlsx 策划配置表
 *
 * Sheet 1: AbnormalState — 异常状态基础数据
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename2 = fileURLToPath(import.meta.url);
const __dirname2 = path.dirname(__filename2);
const OUTPUT = path.resolve(__dirname2, '..', 'data_excel', 'AbnormalState.xlsx');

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

  // ═══ Sheet 1: AbnormalState ═══
  const ws = wb.addWorksheet('AbnormalState');

  // Row 1: 字段名
  ws.addRow([
    'id', 'name', 'duration', 'damageMultiplier',
    'moveDisabled', 'attackDisabled',
    'displacementMode', 'displacementDistance', 'displacementDuration',
    'poseMode', 'visualEffect', 'highlightColor',
    'bossResistRate', 'bossResistDuration',
  ]);

  // Row 2: 类型
  ws.addRow([
    'string', 'string', 'float', 'float',
    'boolean', 'boolean',
    'string', 'float', 'float',
    'string', 'string', 'string',
    'float', 'float',
  ]);

  // Row 3: 中文注释
  ws.addRow([
    'ID', '名称', '硬直持续时间(秒)', '受伤倍率(1.0=无加成)',
    '是否禁止移动', '是否禁止攻击',
    '位移模式(none/hover/push)', '位移距离(px)', '位移时长(秒)',
    '姿态模式(none/airborne/hit/prone)', '美术表现(blink/highlight)', '高亮颜色(hex)',
    'BOSS触发率衰减(0.5=50%)', 'BOSS持续时间衰减(0.5=50%)',
  ]);

  // Row 4+: 数据
  const states = [
    ['float',     '浮空', 1.0,  1.2,  true,  true,  'hover', 36,  1.0,  'airborne', 'blink',     'f6ecff', 0.5, 0.5],
    ['knockback', '击退', 0.5,  1.0,  true,  true,  'push',  72,  0.22, 'hit',      'highlight', 'fff1a8', 0.5, 0.5],
    ['knockdown', '倒地', 1.2,  1.1,  true,  true,  'none',  0,   0,    'prone',    'blink',     'd8d8d8', 0.5, 0.5],
  ];

  for (const row of states) ws.addRow(row);

  // 列宽
  [14, 10, 16, 18, 14, 14, 18, 16, 16, 22, 20, 16, 18, 20].forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  style(ws, states.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] AbnormalState.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
