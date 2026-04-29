/**
 * 生成 Hero.xlsx 策划配置表
 *
 * Sheet 1: Hero — 英雄基础数据
 * Sheet 2: LevelExp — 升级经验曲线
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Hero.xlsx');

// ── 样式常量 ──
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
  // Sheet 1: Hero — 英雄基础数据
  // ═══════════════════════════════════════════════════
  const ws1 = wb.addWorksheet('Hero');

  // Row 1: 字段名
  const fields = [
    'id', 'name', 'job', 'quality', 'positioning',
    'baseHp', 'baseAttack', 'baseDefense', 'baseMoveSpeed', 'weight',
    'rageSkillId', 'rageSkillName', 'rageSkillDesc',
    'unlockCondition', 'faithValue', 'charResourceId', 'runCharResourceId',
  ];
  ws1.addRow(fields);

  // Row 2: 类型
  const types = [
    'string', 'string', 'string', 'string', 'string',
    'int', 'int', 'int', 'int', 'int',
    'string', 'string', 'string',
    'string', 'int', 'string', 'string',
  ];
  ws1.addRow(types);

  // Row 3: 中文注释
  const comments = [
    'ID', '英雄名称', '职业(warrior/mage/ranger)', '品质(SR/SSR/UR)', '定位描述',
    '基础生命值', '基础攻击力', '基础防御力', '基础移动速度', '体重(决定能否推开怪物)',
    '怒气技能ID', '怒气技能名称', '怒气技能描述',
    '解锁条件', '重复获得转信仰值', '角色资源ID(引用ABFileConfig_Char.id)', '跑动资源ID(引用ABFileConfig_Char.id)',
  ];
  ws1.addRow(comments);

  // Row 4+: 数据
  const heroes = [
    [
      'hero_shadow_knight', '暗影剑士', 'warrior', 'SR', '近战/均衡',
      1000, 120, 80, 200, 3,
      'rage_sword_storm', '剑气风暴', '以自身为中心释放高速旋转斩持续3秒大范围伤害，命中100%击退',
      'default', 10, 'char_hero_shadow_knight', 'char_hero_shadow_knight_run',
    ],
    [
      'hero_abyss_mage', '深渊法师', 'mage', 'SR', '远程/高攻低防',
      700, 150, 50, 180, 1,
      'rage_meteor_rain', '陨石天降', '屏幕内随机召唤8颗陨石轰炸每颗范围伤害，命中100%倒地',
      'default', 10, 'char_hero_abyss_mage', 'char_hero_abyss_mage_run',
    ],
    [
      'hero_blood_hunter', '血族猎人', 'ranger', 'SR', '远程/高攻速',
      800, 100, 60, 220, 2,
      'rage_arrow_rain', '血之箭雨', '向天空射出箭雨全屏覆盖2秒附带吸血，命中100%浮空',
      'default', 10, 'char_hero_blood_hunter', 'char_hero_blood_hunter_run',
    ],
  ];

  for (const row of heroes) {
    ws1.addRow(row);
  }

  // 设置列宽
  const colWidths = [22, 12, 12, 10, 16, 12, 12, 12, 14, 12, 20, 12, 40, 16, 14, 22, 24];
  colWidths.forEach((w, i) => { ws1.getColumn(i + 1).width = w; });

  // 应用样式
  applyRowStyle(ws1.getRow(1), HEADER_FILL, HEADER_FONT);
  applyRowStyle(ws1.getRow(2), TYPE_FILL, TYPE_FONT);
  applyRowStyle(ws1.getRow(3), COMMENT_FILL, COMMENT_FONT);
  for (let r = 4; r <= 6; r++) {
    const row = ws1.getRow(r);
    row.height = 24;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = DATA_FONT;
      cell.alignment = CENTER;
    });
  }
  // 主键列加粗
  for (let r = 4; r <= 6; r++) {
    ws1.getCell(r, 1).font = { ...DATA_FONT, bold: true };
  }
  // 冻结前 3 行
  ws1.views = [{ state: 'frozen', ySplit: 3, xSplit: 0, activeCell: 'A4' }];

  // ═══════════════════════════════════════════════════
  // Sheet 2: LevelExp — 升级经验曲线
  // ═══════════════════════════════════════════════════
  const ws2 = wb.addWorksheet('LevelExp');

  ws2.addRow(['level', 'expRequired', 'totalExp', 'hpGrowth', 'attackGrowth', 'defenseGrowth']);
  ws2.addRow(['int', 'int', 'int', 'int', 'int', 'int']);
  ws2.addRow(['等级', '升级所需经验', '累计经验', 'HP成长', '攻击成长', '防御成长']);

  // 升级经验: Lv1→2 需 10 经验, 每级 ×1.3 递增
  let totalExp = 0;
  for (let lv = 1; lv <= 20; lv++) {
    const expReq = lv < 20 ? Math.round(10 * Math.pow(1.3, lv - 1)) : 0;
    totalExp += expReq;
    // 每级成长: HP+50, ATK+8, DEF+5
    ws2.addRow([lv, expReq, totalExp, 50, 8, 5]);
  }

  const levelColWidths = [10, 14, 14, 12, 12, 12];
  levelColWidths.forEach((w, i) => { ws2.getColumn(i + 1).width = w; });

  applyRowStyle(ws2.getRow(1), HEADER_FILL, HEADER_FONT);
  applyRowStyle(ws2.getRow(2), TYPE_FILL, TYPE_FONT);
  applyRowStyle(ws2.getRow(3), COMMENT_FILL, COMMENT_FONT);
  for (let r = 4; r <= 23; r++) {
    const row = ws2.getRow(r);
    row.height = 24;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = DATA_FONT;
      cell.alignment = CENTER;
    });
  }
  ws2.views = [{ state: 'frozen', ySplit: 3, xSplit: 0, activeCell: 'A4' }];

  // ═══════════════════════════════════════════════════
  // 保存
  // ═══════════════════════════════════════════════════
  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Hero.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
