/**
 * 生成 Monster.xlsx 策划配置表
 *
 * Sheet 1: Monster    — 怪物基础数据
 * Sheet 2: SpawnRule  — 刷怪阶段规则
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Monster.xlsx');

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

  // ═══ Sheet 1: Monster ═══
  const ws1 = wb.addWorksheet('Monster');
  ws1.addRow(['id', 'name', 'type', 'hp', 'attack', 'defense', 'moveSpeed', 'bodySize', 'collisionRadiusScale', 'weight', 'expDrop', 'goldDrop', 'rageDrop', 'progressValue', 'meleeSkillId', 'rangedSkillId', 'color', 'charResourceId', 'runCharResourceId']);
  ws1.addRow(['string', 'string', 'string', 'int', 'int', 'int', 'int', 'int', 'float', 'int', 'int', 'int', 'int', 'float', 'string', 'string', 'string', 'string', 'string']);
  ws1.addRow(['ID', '名称', '类型(normal/elite/boss_elite/boss_final)', 'HP', '攻击力', '防御力', '移动速度', '碰撞体大小(px)', '碰撞范围缩放(0.5=减半)', '体重(决定能否被英雄推开)', '经验掉落', '金币掉落', '怒气获取', '进度贡献%', '近战技能ID(引用Skill.id,无近战留空)', '远程技能ID(引用Skill.id,无远程留空)', '颜色(hex)', '角色资源ID(引用ABFileConfig_Char.id)', '跑动资源ID(引用ABFileConfig_Char.id)']);

  const monsters = [
    // Chapter 1 — 黑暗墓地
    ['mon_skeleton',       '骷髅',     'normal',     72,  15, 5,  100, 28, 0.5, 1, 1,  1, 2,  0.005, 'skill_enemy_melee_basic', '',                         'cccccc', 'char_mon_skeleton', ''],
    ['mon_zombie',         '僵尸',     'normal',     112, 12, 10, 70,  32, 0.5, 2, 2,  2, 2,  0.005, 'skill_enemy_melee_knockback', '',                     '7d8c5c', 'char_mon_zombie', ''],
    ['mon_skeleton_archer','骷髅弓手', 'normal',     58,  20, 3,  90,  26, 0.5, 1, 2,  1, 3,  0.005, 'skill_enemy_melee_basic', 'skill_enemy_ranged_arrow', 'bbbbbb', 'char_mon_skeleton_archer', ''],
    ['mon_ghost',          '幽灵',     'normal',     46,  18, 0,  130, 24, 0.5, 1, 1,  1, 2,  0.005, 'skill_enemy_melee_float', 'skill_enemy_ranged_spirit', '8888dd', 'char_mon_ghost', ''],
    ['mon_elite_knight',   '骷髅骑士', 'elite',      390, 35, 20, 80,  36, 0.5, 3, 8,  5, 5,  0.02,  'skill_enemy_melee_elite_cleave', '',                 'ff8800', 'char_mon_elite_knight', ''],
    ['mon_elite_necro',    '亡灵法师', 'elite',      270, 45, 10, 60,  34, 0.5, 2, 10, 8, 5,  0.02,  'skill_enemy_melee_elite_float', 'skill_enemy_ranged_arcane', 'cc44ff', 'char_mon_elite_necro', ''],
    ['mon_boss_bone_dragon','骨龙',    'boss_final', 5800,80, 50, 60,  64, 0.5, 6, 200,50,20, 0,     'skill_enemy_melee_bone_dragon_sweep', 'skill_enemy_ranged_bone_dragon_breath', 'ff2222', 'char_mon_boss_bone_dragon', 'char_mon_boss_bone_dragon_run'],
    // Chapter 2 — 诅咒森林
    ['mon_treant',         '树妖',     'normal',     98,  14, 12, 60,  34, 0.5, 2, 2,  2, 2,  0.005, 'skill_enemy_melee_knockdown', '',                         '44aa44', 'char_mon_treant', 'char_mon_treant_run'],
    ['mon_wolf',           '狼人',     'normal',     84,  22, 6,  140, 30, 0.5, 2, 2,  1, 3,  0.005, 'skill_enemy_melee_knockback', '',                         '886644', 'char_mon_wolf', ''],
    ['mon_vine',           '缠藤',     'normal',     126, 10, 15, 40,  30, 0.5, 2, 2,  2, 2,  0.005, 'skill_enemy_melee_knockdown', '',                         '228822', 'char_mon_vine', ''],
    ['mon_spider',         '毒蛛',     'normal',     64,  25, 4,  120, 24, 0.5, 1, 2,  1, 3,  0.005, 'skill_enemy_melee_knockdown', '',                         '664488', 'char_mon_spider', ''],
    ['mon_elite_ancient',  '远古树人', 'elite',      520, 40, 25, 50,  40, 0.5, 4, 12, 8, 6,  0.02,  'skill_enemy_melee_elite_cleave', '',                     'ff6600', 'char_mon_elite_ancient', ''],
    ['mon_boss_forest_king','森林之王','boss_final',  6900,90, 55, 50,  68, 0.5, 7, 250,60,25, 0,     'skill_enemy_melee_forest_king_crush', 'skill_enemy_ranged_forest_king_seed_burst', 'ff4400', 'char_mon_boss_forest_king', 'char_mon_boss_forest_king_run'],
    // Chapter 3 — 熔岩地牢
    ['mon_imp',            '小恶魔',   'normal',     78,  20, 6,  110, 26, 0.5, 1, 2,  2, 2,  0.005, 'skill_enemy_melee_knockback', '',                             'dd4444', 'char_mon_imp', 'char_mon_imp_run'],
    ['mon_golem',          '岩石傀儡', 'normal',     162, 16, 20, 50,  36, 0.5, 4, 3,  2, 2,  0.005, 'skill_enemy_melee_knockdown', '',                             '996633', 'char_mon_golem', 'char_mon_golem_run'],
    ['mon_fire_bat',       '火蝙蝠',   'normal',     50,  28, 2,  150, 22, 0.5, 1, 2,  1, 3,  0.005, 'skill_enemy_melee_float', '',                                 'ff6644', 'char_mon_fire_bat', ''],
    ['mon_lava_slime',     '熔岩史莱姆','normal',    138, 18, 14, 60,  30, 0.5, 2, 2,  2, 2,  0.005, 'skill_enemy_melee_knockdown', '',                             'ff8833', 'char_mon_lava_slime', 'char_mon_lava_slime_run'],
    ['mon_elite_demon',    '恶魔统领', 'elite',      650, 50, 30, 70,  42, 0.5, 4, 15, 10,8,  0.02,  'skill_enemy_melee_elite_float', 'skill_enemy_ranged_demon_fire', 'ff3300', 'char_mon_elite_demon', 'char_mon_elite_demon_run'],
    ['mon_boss_dragon',    '炎龙',     'boss_final', 9200,110,65, 55,  72, 0.5, 8, 300,80,30, 0,     'skill_enemy_melee_flame_dragon_burst', 'skill_enemy_ranged_flame_dragon_fireball', 'ff0000', 'char_mon_boss_dragon', 'char_mon_boss_dragon_run'],
  ];
  for (const row of monsters) ws1.addRow(row);

  [18,10,14,8,8,8,10,12,14,10,8,8,8,10,22,22,10,24,24].forEach((w,i) => { ws1.getColumn(i+1).width = w; });
  style(ws1, monsters.length);

  // ═══ Sheet 2: SpawnRule ═══
  const ws2 = wb.addWorksheet('SpawnRule');
  ws2.addRow(['id', 'phaseStart', 'phaseEnd', 'spawnInterval', 'countMin', 'countMax', 'monsterPool', 'eliteChance']);
  ws2.addRow(['string', 'int', 'int', 'int', 'int', 'int', 'string[]', 'float']);
  ws2.addRow(['ID', '阶段开始时间(s)', '阶段结束时间(s)', '刷新间隔(ms)', '每波最少', '每波最多', '怪物池(;分隔)', '精英出现概率']);

  const rules = [
    ['phase_1', 0,   120, 2000, 3,  5,  'mon_skeleton;mon_zombie',                    0],
    ['phase_2', 120, 300, 1500, 5,  10, 'mon_skeleton;mon_zombie;mon_skeleton_archer', 0.05],
    ['phase_3', 300, 600, 1000, 10, 15, 'mon_skeleton;mon_zombie;mon_skeleton_archer;mon_ghost', 0.1],
  ];
  for (const row of rules) ws2.addRow(row);

  [12,14,14,14,10,10,40,12].forEach((w,i) => { ws2.getColumn(i+1).width = w; });
  style(ws2, rules.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Monster.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
