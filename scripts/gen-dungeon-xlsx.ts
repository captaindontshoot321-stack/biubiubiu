/**
 * 生成 Dungeon.xlsx 策划配置表
 *
 * Sheet 1: Chapter     — 章节数据
 * Sheet 2: Difficulty   — 难度数据
 * Sheet 3: Milestone    — 进度里程碑（BOSS 触发点）
 * Sheet 4: ClearReward  — 通关奖励掉落包映射
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Dungeon.xlsx');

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

  // ═══ Sheet 1: Chapter ═══
  const ws1 = wb.addWorksheet('Chapter');
  ws1.addRow(['id', 'name', 'themeEnemies', 'finalBossId', 'unlockCondition', 'duration']);
  ws1.addRow(['string', 'string', 'string[]', 'string', 'string', 'int']);
  ws1.addRow(['ID', '章节名', '主题怪物ID(;分隔)', '最终BOSS ID', '解锁条件', '单局时长(秒)']);

  const chapters = [
    ['chapter_1', '黑暗墓地', 'mon_skeleton;mon_zombie;mon_skeleton_archer;mon_ghost', 'mon_boss_bone_dragon', 'default', 300],
    ['chapter_2', '诅咒森林', 'mon_treant;mon_wolf;mon_vine;mon_spider', 'mon_boss_forest_king', 'clear_chapter_1', 360],
    ['chapter_3', '熔岩地牢', 'mon_imp;mon_golem;mon_fire_bat;mon_lava_slime', 'mon_boss_dragon', 'clear_chapter_2', 420],
  ];
  for (const row of chapters) ws1.addRow(row);

  [14, 12, 44, 22, 16, 12].forEach((w, i) => { ws1.getColumn(i + 1).width = w; });
  style(ws1, chapters.length);

  // ═══ Sheet 2: Difficulty ═══
  const ws2 = wb.addWorksheet('Difficulty');
  ws2.addRow(['id', 'name', 'statMultiplier', 'rewardMultiplier', 'unlockCondition', 'staminaCost']);
  ws2.addRow(['string', 'string', 'float', 'float', 'string', 'int']);
  ws2.addRow(['ID', '难度名', '数值倍率', '奖励倍率', '解锁条件', '体力消耗']);

  const difficulties = [
    ['diff_easy',   '简单', 1.0, 1.0, 'default', 5],
    ['diff_normal', '普通', 1.5, 1.5, 'clear_easy', 8],
    ['diff_hard',   '困难', 2.5, 2.5, 'clear_normal', 10],
    ['diff_hell',   '地狱', 4.0, 4.0, 'clear_hard', 15],
  ];
  for (const row of difficulties) ws2.addRow(row);

  [14, 10, 12, 12, 14, 12].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });
  style(ws2, difficulties.length);

  // ═══ Sheet 3: Milestone ═══
  const ws3 = wb.addWorksheet('Milestone');
  ws3.addRow(['id', 'progress', 'eventType', 'spawnMonsterId', 'description']);
  ws3.addRow(['string', 'float', 'string', 'string', 'string']);
  ws3.addRow(['ID', '触发进度(0-1)', '事件类型(elite_boss/final_boss/buff_enemies)', '生成怪物ID', '描述']);

  const milestones = [
    ['ms_elite_1',  0.25, 'elite_boss',   'mon_elite_knight', '25%进度：骷髅骑士出现'],
    ['ms_elite_2',  0.50, 'elite_boss',   'mon_elite_necro',  '50%进度：亡灵法师出现+怪物增强'],
    ['ms_elite_3',  0.75, 'elite_boss',   'mon_elite_knight', '75%进度：骷髅骑士出现+再增强'],
    ['ms_final',    1.00, 'final_boss',   'mon_boss_bone_dragon', '100%进度：骨龙BOSS'],
  ];
  for (const row of milestones) ws3.addRow(row);

  [14, 12, 14, 22, 36].forEach((w, i) => { ws3.getColumn(i + 1).width = w; });
  style(ws3, milestones.length);

  // ═══ Sheet 4: ClearReward ═══
  const ws4 = wb.addWorksheet('ClearReward');
  ws4.addRow(['id', 'chapterId', 'difficultyId', 'clearRewardDropPackId', 'description']);
  ws4.addRow(['string', 'string', 'string', 'string', 'string']);
  ws4.addRow(['ID', '章节ID', '难度ID', '通关奖励掉落包ID', '描述']);

  const clearRewards = [
    ['clear_reward_ch1_easy', 'chapter_1', 'diff_easy', 'drop_chapter_1_diff_easy', '第一章简单通关奖励'],
    ['clear_reward_ch1_normal', 'chapter_1', 'diff_normal', 'drop_chapter_1_diff_normal', '第一章普通通关奖励'],
    ['clear_reward_ch1_hard', 'chapter_1', 'diff_hard', 'drop_chapter_1_diff_hard', '第一章困难通关奖励'],
    ['clear_reward_ch1_hell', 'chapter_1', 'diff_hell', 'drop_chapter_1_diff_hell', '第一章地狱通关奖励'],
    ['clear_reward_ch2_easy', 'chapter_2', 'diff_easy', 'drop_chapter_2_diff_easy', '第二章简单通关奖励'],
    ['clear_reward_ch2_normal', 'chapter_2', 'diff_normal', 'drop_chapter_2_diff_normal', '第二章普通通关奖励'],
    ['clear_reward_ch2_hard', 'chapter_2', 'diff_hard', 'drop_chapter_2_diff_hard', '第二章困难通关奖励'],
    ['clear_reward_ch2_hell', 'chapter_2', 'diff_hell', 'drop_chapter_2_diff_hell', '第二章地狱通关奖励'],
    ['clear_reward_ch3_easy', 'chapter_3', 'diff_easy', 'drop_chapter_3_diff_easy', '第三章简单通关奖励'],
    ['clear_reward_ch3_normal', 'chapter_3', 'diff_normal', 'drop_chapter_3_diff_normal', '第三章普通通关奖励'],
    ['clear_reward_ch3_hard', 'chapter_3', 'diff_hard', 'drop_chapter_3_diff_hard', '第三章困难通关奖励'],
    ['clear_reward_ch3_hell', 'chapter_3', 'diff_hell', 'drop_chapter_3_diff_hell', '第三章地狱通关奖励'],
  ];
  for (const row of clearRewards) ws4.addRow(row);

  [24, 16, 16, 26, 28].forEach((w, i) => { ws4.getColumn(i + 1).width = w; });
  style(ws4, clearRewards.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Dungeon.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
