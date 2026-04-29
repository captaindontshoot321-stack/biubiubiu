/**
 * 生成 Mercenary.xlsx 策划配置表
 *
 * Sheet 1: Mercenary  — 佣兵基础数据（Phase 2 先做 3 个 R 品质）
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename2 = fileURLToPath(import.meta.url);
const __dirname2 = path.dirname(__filename2);
const OUTPUT = path.resolve(__dirname2, '..', 'data_excel', 'Mercenary.xlsx');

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
  try {
    await wb.xlsx.readFile(OUTPUT);
  } catch {
    // 首次创建时文件不存在，忽略即可
  }

  const existing = wb.getWorksheet('Mercenary');
  if (existing) {
    wb.removeWorksheet(existing.id);
  }

  const ws = wb.addWorksheet('Mercenary');

  ws.addRow([
    'id', 'name', 'quality', 'initStar', 'classLimit',
    'grantAbnormal', 'grantRate',
    'triggerCondition', 'baseCd',
    'attack', 'hp', 'defense', 'moveSpeed',
    'skillName', 'skillDesc', 'skillDamageMultiplier', 'skillRadius',
    'color', 'charResourceId', 'runCharResourceId',
  ]);

  ws.addRow([
    'string', 'string', 'string', 'int', 'string',
    'string', 'float',
    'string', 'int',
    'int', 'int', 'int', 'int',
    'string', 'string', 'float', 'int',
    'string', 'string', 'string',
  ]);

  ws.addRow([
    'ID', '名称', '品质(R/SR/SSR)', '初始星级', '职业限制(all/warrior/mage/ranger)',
    '赋予异常类型(float/knockback/knockdown)', '赋予触发率',
    '登场触发条件(float/knockback/knockdown)', '登场基础CD(秒)',
    '攻击力', '生命值', '防御力', '移动速度',
    '登场技能名', '技能描述', '技能伤害倍率(基于英雄ATK)', '技能范围(px)',
    '颜色(hex)', '角色资源ID', '跑动资源ID',
  ]);

  const mercenaries = [
    ['merc_wind_runner', '风行者', 'R', 3, 'all', 'float', 0.08, 'float', 60, 80, 500, 30, 160, '旋风斩', '原地旋转攻击周围敌人', 2.5, 120, '44ddaa', 'char_merc_wind_runner', 'char_merc_wind_runner_run'],
    ['merc_hound_master', '猎犬师', 'R', 3, 'all', 'knockdown', 0.06, 'knockdown', 65, 90, 450, 25, 140, '猎犬突袭', '召唤猎犬群冲锋', 3.0, 150, 'aa8844', 'char_merc_hound_master', 'char_merc_hound_master_run'],
    ['merc_stone_thrower', '投石手', 'R', 3, 'all', 'knockback', 0.07, 'knockback', 60, 100, 400, 20, 120, '巨石轰炸', '投掷巨石砸向目标群', 3.5, 100, '8888aa', 'char_merc_stone_thrower', 'char_merc_stone_thrower_run'],

    ['merc_iron_shield', '铁盾兵', 'SR', 4, 'warrior', 'knockback', 0.12, 'knockback', 70, 135, 760, 60, 115, '盾墙冲锋', '向前冲撞并范围击退', 3.8, 120, '6f8fa6', 'char_merc_iron_shield', 'char_merc_iron_shield_run'],
    ['merc_frost_archer', '寒冰射手', 'SR', 4, 'ranger', 'float', 0.10, 'float', 75, 145, 620, 42, 155, '冰封箭雨', '冰箭齐射并减速敌群', 4.0, 165, '7ec8e3', 'char_merc_frost_archer', 'char_merc_frost_archer_run'],
    ['merc_shadow_assassin', '暗影刺客', 'SR', 4, 'all', 'knockdown', 0.10, 'knockdown', 70, 168, 560, 38, 180, '暗杀突袭', '瞬移突进低血目标', 4.3, 110, '5b4b8a', 'char_merc_shadow_assassin', 'char_merc_shadow_assassin_run'],
    ['merc_warhammer_knight', '重锤骑士', 'SR', 4, 'warrior', 'knockback', 0.11, 'knockdown', 75, 160, 820, 68, 108, '震地锤击', '大范围砸地产生倒地', 4.4, 135, '9b7653', 'char_merc_warhammer_knight', 'char_merc_warhammer_knight_run'],
    ['merc_elf_archer', '精灵弓手', 'SR', 4, 'ranger', 'knockback', 0.09, 'knockback', 70, 152, 610, 40, 170, '穿透箭雨', '直线穿透形成弹幕', 4.1, 170, '4caf50', 'char_merc_elf_archer', 'char_merc_elf_archer_run'],
    ['merc_thunder_mage', '雷霆法师', 'SR', 4, 'mage', 'knockback', 0.10, 'knockback', 70, 158, 590, 36, 150, '连锁雷电', '闪电弹射多个目标', 4.2, 160, '9c88ff', 'char_merc_thunder_mage', 'char_merc_thunder_mage_run'],

    ['merc_brute_giant', '蛮力巨人', 'SSR', 5, 'warrior', 'knockdown', 0.15, 'knockdown', 85, 210, 1150, 88, 92, '大地震击', '跃起重砸并大范围倒地', 5.2, 150, 'b5651d', 'char_merc_brute_giant', 'char_merc_brute_giant_run'],
    ['merc_flame_herald', '炎魔使者', 'SSR', 5, 'mage', 'float', 0.12, 'float', 80, 205, 760, 48, 145, '烈焰风暴', '持续火焰席卷大范围', 5.0, 185, 'ff7043', 'char_merc_flame_herald', 'char_merc_flame_herald_run'],
    ['merc_holy_priest', '圣光牧师', 'SSR', 5, 'all', 'float', 0.10, 'float', 90, 175, 880, 58, 132, '神圣光辉', '治疗友方并浮空敌人', 4.8, 170, 'f4d35e', 'char_merc_holy_priest', 'char_merc_holy_priest_run'],
    ['merc_wolf_rider', '狂暴狼骑', 'SSR', 5, 'all', 'knockback', 0.13, 'knockback', 80, 198, 790, 52, 190, '狼骑冲锋', '高速贯穿一线敌人', 5.1, 175, '8d6e63', 'char_merc_wolf_rider', 'char_merc_wolf_rider_run'],
    ['merc_poison_mage', '毒雾术士', 'SSR', 5, 'mage', 'knockdown', 0.11, 'knockdown', 85, 188, 760, 44, 138, '剧毒沼泽', '制造大范围持续毒雾', 5.0, 180, '6ab04c', 'char_merc_poison_mage', 'char_merc_poison_mage_run'],
    ['merc_eagle_hunter', '鹰眼猎手', 'SSR', 5, 'ranger', 'float', 0.11, 'float', 80, 200, 720, 46, 176, '致命狙击', '锁定低血目标造成重创', 5.3, 150, '00acc1', 'char_merc_eagle_hunter', 'char_merc_eagle_hunter_run'],
    ['merc_undead_knight', '亡灵骑士', 'SSR', 5, 'warrior', 'knockdown', 0.14, 'knockback', 85, 215, 980, 74, 120, '亡灵冲锋', '召唤亡骑冲锋并扩散恐惧', 5.2, 160, '7f8c8d', 'char_merc_undead_knight', 'char_merc_undead_knight_run'],
    ['merc_shadow_mage', '暗影法师', 'SSR', 5, 'mage', 'float', 0.13, 'knockdown', 85, 208, 730, 42, 148, '暗影牢笼', '封锁区域并持续抽取生命', 5.4, 170, '6c5ce7', 'char_merc_shadow_mage', 'char_merc_shadow_mage_run'],
    ['merc_blood_slayer', '血刃杀手', 'SSR', 5, 'ranger', 'knockdown', 0.12, 'float', 80, 202, 700, 44, 182, '致命飞刃', '全方向飞刃弹射清场', 5.3, 165, 'c0392b', 'char_merc_blood_slayer', 'char_merc_blood_slayer_run'],
  ];

  for (const row of mercenaries) ws.addRow(row);

  [20, 12, 8, 8, 12, 14, 10, 14, 10, 8, 8, 8, 10, 12, 26, 14, 10, 10, 22, 24].forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  style(ws, mercenaries.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Mercenary.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
