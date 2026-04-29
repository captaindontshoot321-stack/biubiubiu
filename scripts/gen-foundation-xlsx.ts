import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data_excel');

const HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } };
const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
const TYPE_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
const COMMENT_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
const CENTER: Partial<ExcelJS.Alignment> = { horizontal: 'center', vertical: 'middle' };

function styleWorksheet(ws: ExcelJS.Worksheet, dataRows: number): void {
  [1, 2, 3].forEach((rowIndex) => {
    ws.getRow(rowIndex).height = 24;
  });

  ws.getRow(1).eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = CENTER;
  });
  ws.getRow(2).eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = TYPE_FILL;
    cell.alignment = CENTER;
  });
  ws.getRow(3).eachCell({ includeEmpty: true }, (cell) => {
    cell.fill = COMMENT_FILL;
    cell.alignment = CENTER;
  });

  for (let rowIndex = 4; rowIndex <= 3 + dataRows; rowIndex++) {
    ws.getRow(rowIndex).height = 24;
    ws.getRow(rowIndex).eachCell({ includeEmpty: true }, (cell) => {
      cell.alignment = CENTER;
    });
    ws.getCell(rowIndex, 1).font = { bold: true, size: 10 };
  }

  ws.views = [{ state: 'frozen', ySplit: 3 }];
}

function writeStandardSheet(
  ws: ExcelJS.Worksheet,
  headers: string[],
  types: string[],
  comments: string[],
  rows: Array<Array<string | number | boolean>>,
  widths: number[],
): void {
  ws.addRow(headers);
  ws.addRow(types);
  ws.addRow(comments);
  rows.forEach((row) => ws.addRow(row));
  widths.forEach((width, index) => {
    ws.getColumn(index + 1).width = width;
  });
  styleWorksheet(ws, rows.length);
}

async function writeAttributeWorkbook(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Attribute');

  writeStandardSheet(
    ws,
    ['id', 'name', 'ownerModule', 'category', 'valueType', 'displayUnit', 'precision', 'isPercent', 'isCombatStat', 'description'],
    ['string', 'string', 'string', 'string', 'string', 'string', 'int', 'boolean', 'boolean', 'string'],
    ['属性ID', '显示名', '唯一归属模块', '属性类别', '数值类型(flat/percent/mechanic)', '展示单位', '小数位', '是否百分比', '是否战斗属性', '描述'],
    [
      ['attackFlat', '攻击力', 'weapon_refine', 'offense', 'flat', '', 0, false, true, '武器洗炼和部分成长消耗读取的固定攻击力条目'],
      ['critRate', '暴击率', 'weapon_refine', 'offense', 'percent', '%', 1, true, true, '以小数存储，显示时转百分比'],
      ['critDamage', '暴击伤害', 'weapon_refine', 'offense', 'percent', '%', 1, true, true, '暴伤增幅'],
      ['skillDamagePct', '技能伤害', 'weapon_refine', 'offense', 'percent', '%', 1, true, true, '技能倍率加成'],
      ['abnormalChance', '异常触发率', 'weapon_refine', 'mechanic', 'percent', '%', 1, true, true, '异常状态附加触发率'],
      ['attackPct', '攻击力%', 'equipment_sub', 'offense', 'percent', '%', 1, true, true, '装备副属性提供的攻击百分比'],
      ['defensePct', '防御力%', 'equipment_sub', 'defense', 'percent', '%', 1, true, true, '装备副属性提供的防御百分比'],
      ['hpPct', '生命值%', 'equipment_sub', 'survival', 'percent', '%', 1, true, true, '装备副属性提供的生命百分比'],
      ['damageReductionPct', '伤害减免', 'equipment_sub', 'survival', 'percent', '%', 1, true, true, '百分比伤害减免'],
      ['cooldownReductionPct', '冷却缩减', 'equipment_sub', 'utility', 'percent', '%', 1, true, true, '技能冷却缩减'],
      ['hpFlat', '生命值', 'gem_stat', 'survival', 'flat', '', 0, false, true, '宝石固定生命条目'],
      ['defenseFlat', '防御力', 'gem_stat', 'defense', 'flat', '', 0, false, true, '宝石固定防御条目'],
      ['moveSpeed', '移动速度', 'gem_stat', 'utility', 'flat', '', 0, false, true, '固定移速条目'],
      ['expGainPct', '经验获取', 'gem_stat', 'utility', 'percent', '%', 1, true, true, '经验球与结算经验增益'],
      ['pickupRange', '拾取范围', 'gem_stat', 'utility', 'flat', '', 0, false, true, '经验球自动吸附范围'],
      ['hpRegen', '生命恢复', 'gem_stat', 'survival', 'flat', '', 0, false, true, '持续生命恢复'],
      ['attackRange', '攻击范围', 'weapon_star', 'handling', 'flat', '', 0, false, true, '武器升星控制手感半径'],
      ['attackSpeed', '攻击速度', 'weapon_star', 'handling', 'percent', '%', 1, true, true, '普攻攻速增益'],
      ['rageGainPct', '怒气获取', 'weapon_star', 'handling', 'percent', '%', 1, true, true, '怒气获取增幅'],
      ['projectileSplit', '分裂弹道', 'set_affix', 'mechanic', 'mechanic', '', 0, false, false, '套装机制型词缀展示项'],
    ],
    [18, 14, 16, 12, 12, 10, 10, 12, 12, 40],
  );

  await wb.xlsx.writeFile(path.join(DATA_DIR, 'Attribute.xlsx'));
}

async function writeDropWorkbook(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const packWs = wb.addWorksheet('DropPack');
  const groupWs = wb.addWorksheet('DropGroup');

  writeStandardSheet(
    packWs,
    ['id', 'packId', 'packName', 'rollType', 'targetType', 'targetId', 'minTimes', 'maxTimes', 'weight', 'probability', 'noRepeat', 'description'],
    ['string', 'string', 'string', 'string', 'string', 'string', 'int', 'int', 'int', 'float', 'boolean', 'string'],
    ['条目ID', '掉落包ID', '掉落包名称', 'rollType(single/multi)', '目标类型(item/group)', '目标ID', '最小次数', '最大次数', '权重', '命中概率(0-1)', '是否同包去重', '说明'],
    [
      ['drop_ch1_easy_gold', 'drop_chapter_1_diff_easy', '第一章简单奖励', 'multi', 'item', 'gold', 600, 900, 0, 1, false, '稳定金币掉落'],
      ['drop_ch1_easy_diamond', 'drop_chapter_1_diff_easy', '第一章简单奖励', 'multi', 'item', 'diamond', 20, 30, 0, 1, false, '基础钻石掉落'],
      ['drop_ch1_easy_equipment', 'drop_chapter_1_diff_easy', '第一章简单奖励', 'multi', 'equipment', 'random', 1, 1, 0, 1, false, '基础装备掉落'],
      ['drop_ch1_easy_gem', 'drop_chapter_1_diff_easy', '第一章简单奖励', 'multi', 'gem', 'random', 1, 1, 0, 0.6, false, '基础宝石掉落'],
      ['drop_ch1_easy_book', 'drop_chapter_1_diff_easy', '第一章简单奖励', 'multi', 'item', 'expBook', 1, 2, 0, 0.7, false, '低难度经验书'],
      ['drop_ch1_easy_ticket', 'drop_chapter_1_diff_easy', '第一章简单奖励', 'single', 'group', 'drop_group_ticket_low', 1, 1, 100, 1, true, '门票池'],
      ['drop_ch1_normal_gold', 'drop_chapter_1_diff_normal', '第一章普通奖励', 'multi', 'item', 'gold', 950, 1300, 0, 1, false, '普通金币掉落'],
      ['drop_ch1_normal_diamond', 'drop_chapter_1_diff_normal', '第一章普通奖励', 'multi', 'item', 'diamond', 35, 50, 0, 1, false, '普通钻石掉落'],
      ['drop_ch1_normal_equipment', 'drop_chapter_1_diff_normal', '第一章普通奖励', 'multi', 'equipment', 'random', 1, 2, 0, 1, false, '普通装备掉落'],
      ['drop_ch1_normal_gem', 'drop_chapter_1_diff_normal', '第一章普通奖励', 'multi', 'gem', 'random', 1, 1, 0, 0.8, false, '普通宝石掉落'],
      ['drop_ch1_normal_book', 'drop_chapter_1_diff_normal', '第一章普通奖励', 'multi', 'item', 'expBook', 2, 3, 0, 0.8, false, '经验书'],
      ['drop_ch1_normal_ticket', 'drop_chapter_1_diff_normal', '第一章普通奖励', 'single', 'group', 'drop_group_ticket_mid', 1, 1, 100, 1, true, '门票池'],
      ['drop_ch1_hard_gold', 'drop_chapter_1_diff_hard', '第一章困难奖励', 'multi', 'item', 'gold', 1500, 2100, 0, 1, false, '困难金币掉落'],
      ['drop_ch1_hard_diamond', 'drop_chapter_1_diff_hard', '第一章困难奖励', 'multi', 'item', 'diamond', 55, 80, 0, 1, false, '困难钻石掉落'],
      ['drop_ch1_hard_equipment', 'drop_chapter_1_diff_hard', '第一章困难奖励', 'multi', 'equipment', 'random', 2, 2, 0, 1, false, '困难装备掉落'],
      ['drop_ch1_hard_gem', 'drop_chapter_1_diff_hard', '第一章困难奖励', 'multi', 'gem', 'random', 1, 2, 0, 0.9, false, '困难宝石掉落'],
      ['drop_ch1_hard_star', 'drop_chapter_1_diff_hard', '第一章困难奖励', 'multi', 'item', 'starStone', 4, 8, 0, 0.85, false, '升星石'],
      ['drop_ch1_hard_ticket', 'drop_chapter_1_diff_hard', '第一章困难奖励', 'single', 'group', 'drop_group_ticket_high', 1, 1, 100, 1, true, '高阶门票池'],
      ['drop_ch1_hell_gold', 'drop_chapter_1_diff_hell', '第一章地狱奖励', 'multi', 'item', 'gold', 2400, 3200, 0, 1, false, '地狱金币掉落'],
      ['drop_ch1_hell_diamond', 'drop_chapter_1_diff_hell', '第一章地狱奖励', 'multi', 'item', 'diamond', 90, 130, 0, 1, false, '地狱钻石掉落'],
      ['drop_ch1_hell_equipment', 'drop_chapter_1_diff_hell', '第一章地狱奖励', 'multi', 'equipment', 'random', 2, 3, 0, 1, false, '地狱装备掉落'],
      ['drop_ch1_hell_gem', 'drop_chapter_1_diff_hell', '第一章地狱奖励', 'multi', 'gem', 'random', 2, 2, 0, 1, false, '地狱宝石掉落'],
      ['drop_ch1_hell_star', 'drop_chapter_1_diff_hell', '第一章地狱奖励', 'multi', 'item', 'starStone', 8, 14, 0, 1, false, '高额升星石'],
      ['drop_ch1_hell_bonus', 'drop_chapter_1_diff_hell', '第一章地狱奖励', 'single', 'group', 'drop_group_progression_1', 1, 1, 100, 1, true, '养成池'],
      ['drop_ch2_easy_gold', 'drop_chapter_2_diff_easy', '第二章简单奖励', 'multi', 'item', 'gold', 900, 1200, 0, 1, false, '稳定金币'],
      ['drop_ch2_easy_diamond', 'drop_chapter_2_diff_easy', '第二章简单奖励', 'multi', 'item', 'diamond', 30, 45, 0, 1, false, '基础钻石'],
      ['drop_ch2_easy_equipment', 'drop_chapter_2_diff_easy', '第二章简单奖励', 'multi', 'equipment', 'random', 1, 1, 0, 1, false, '基础装备'],
      ['drop_ch2_easy_gem', 'drop_chapter_2_diff_easy', '第二章简单奖励', 'multi', 'gem', 'random', 1, 1, 0, 0.7, false, '基础宝石'],
      ['drop_ch2_easy_exp', 'drop_chapter_2_diff_easy', '第二章简单奖励', 'multi', 'item', 'expBook', 2, 3, 0, 0.75, false, '经验书'],
      ['drop_ch2_easy_ticket', 'drop_chapter_2_diff_easy', '第二章简单奖励', 'single', 'group', 'drop_group_ticket_mid', 1, 1, 100, 1, true, '门票池'],
      ['drop_ch2_normal_gold', 'drop_chapter_2_diff_normal', '第二章普通奖励', 'multi', 'item', 'gold', 1400, 1900, 0, 1, false, '金币'],
      ['drop_ch2_normal_diamond', 'drop_chapter_2_diff_normal', '第二章普通奖励', 'multi', 'item', 'diamond', 50, 70, 0, 1, false, '普通钻石'],
      ['drop_ch2_normal_equipment', 'drop_chapter_2_diff_normal', '第二章普通奖励', 'multi', 'equipment', 'random', 1, 2, 0, 1, false, '普通装备'],
      ['drop_ch2_normal_gem', 'drop_chapter_2_diff_normal', '第二章普通奖励', 'multi', 'gem', 'random', 1, 2, 0, 0.85, false, '普通宝石'],
      ['drop_ch2_normal_star', 'drop_chapter_2_diff_normal', '第二章普通奖励', 'multi', 'item', 'starStone', 4, 7, 0, 0.8, false, '升星石'],
      ['drop_ch2_normal_bonus', 'drop_chapter_2_diff_normal', '第二章普通奖励', 'single', 'group', 'drop_group_progression_1', 1, 1, 100, 1, true, '养成材料池'],
      ['drop_ch2_hard_gold', 'drop_chapter_2_diff_hard', '第二章困难奖励', 'multi', 'item', 'gold', 2100, 2800, 0, 1, false, '金币'],
      ['drop_ch2_hard_diamond', 'drop_chapter_2_diff_hard', '第二章困难奖励', 'multi', 'item', 'diamond', 80, 110, 0, 1, false, '困难钻石'],
      ['drop_ch2_hard_equipment', 'drop_chapter_2_diff_hard', '第二章困难奖励', 'multi', 'equipment', 'random', 2, 3, 0, 1, false, '困难装备'],
      ['drop_ch2_hard_gem', 'drop_chapter_2_diff_hard', '第二章困难奖励', 'multi', 'gem', 'random', 2, 2, 0, 1, false, '困难宝石'],
      ['drop_ch2_hard_bonus', 'drop_chapter_2_diff_hard', '第二章困难奖励', 'single', 'group', 'drop_group_progression_2', 1, 1, 100, 1, true, '进阶养成池'],
      ['drop_ch2_hard_ticket', 'drop_chapter_2_diff_hard', '第二章困难奖励', 'single', 'group', 'drop_group_ticket_high', 1, 1, 100, 1, true, '高阶门票'],
      ['drop_ch2_hell_gold', 'drop_chapter_2_diff_hell', '第二章地狱奖励', 'multi', 'item', 'gold', 3200, 4200, 0, 1, false, '金币'],
      ['drop_ch2_hell_diamond', 'drop_chapter_2_diff_hell', '第二章地狱奖励', 'multi', 'item', 'diamond', 120, 160, 0, 1, false, '地狱钻石'],
      ['drop_ch2_hell_equipment', 'drop_chapter_2_diff_hell', '第二章地狱奖励', 'multi', 'equipment', 'random', 3, 3, 0, 1, false, '地狱装备'],
      ['drop_ch2_hell_gem', 'drop_chapter_2_diff_hell', '第二章地狱奖励', 'multi', 'gem', 'random', 2, 3, 0, 1, false, '地狱宝石'],
      ['drop_ch2_hell_bonus', 'drop_chapter_2_diff_hell', '第二章地狱奖励', 'single', 'group', 'drop_group_progression_2', 2, 2, 100, 1, true, '双倍养成池'],
      ['drop_ch2_hell_bond', 'drop_chapter_2_diff_hell', '第二章地狱奖励', 'multi', 'item', 'bondSeal', 1, 2, 0, 0.45, false, '羁绊印记'],
      ['drop_ch3_easy_gold', 'drop_chapter_3_diff_easy', '第三章简单奖励', 'multi', 'item', 'gold', 1300, 1800, 0, 1, false, '金币'],
      ['drop_ch3_easy_diamond', 'drop_chapter_3_diff_easy', '第三章简单奖励', 'multi', 'item', 'diamond', 40, 60, 0, 1, false, '基础钻石'],
      ['drop_ch3_easy_equipment', 'drop_chapter_3_diff_easy', '第三章简单奖励', 'multi', 'equipment', 'random', 1, 2, 0, 1, false, '基础装备'],
      ['drop_ch3_easy_gem', 'drop_chapter_3_diff_easy', '第三章简单奖励', 'multi', 'gem', 'random', 1, 2, 0, 0.8, false, '基础宝石'],
      ['drop_ch3_easy_star', 'drop_chapter_3_diff_easy', '第三章简单奖励', 'multi', 'item', 'starStone', 5, 8, 0, 0.7, false, '升星石'],
      ['drop_ch3_easy_bonus', 'drop_chapter_3_diff_easy', '第三章简单奖励', 'single', 'group', 'drop_group_progression_1', 1, 1, 100, 1, true, '养成池'],
      ['drop_ch3_normal_gold', 'drop_chapter_3_diff_normal', '第三章普通奖励', 'multi', 'item', 'gold', 2200, 3000, 0, 1, false, '金币'],
      ['drop_ch3_normal_diamond', 'drop_chapter_3_diff_normal', '第三章普通奖励', 'multi', 'item', 'diamond', 70, 100, 0, 1, false, '普通钻石'],
      ['drop_ch3_normal_equipment', 'drop_chapter_3_diff_normal', '第三章普通奖励', 'multi', 'equipment', 'random', 2, 3, 0, 1, false, '普通装备'],
      ['drop_ch3_normal_gem', 'drop_chapter_3_diff_normal', '第三章普通奖励', 'multi', 'gem', 'random', 2, 2, 0, 0.9, false, '普通宝石'],
      ['drop_ch3_normal_bonus', 'drop_chapter_3_diff_normal', '第三章普通奖励', 'single', 'group', 'drop_group_progression_2', 1, 1, 100, 1, true, '进阶池'],
      ['drop_ch3_normal_refine', 'drop_chapter_3_diff_normal', '第三章普通奖励', 'multi', 'item', 'refineHammer', 1, 2, 0, 0.5, false, '精炼锤'],
      ['drop_ch3_hard_gold', 'drop_chapter_3_diff_hard', '第三章困难奖励', 'multi', 'item', 'gold', 3600, 4600, 0, 1, false, '金币'],
      ['drop_ch3_hard_diamond', 'drop_chapter_3_diff_hard', '第三章困难奖励', 'multi', 'item', 'diamond', 110, 150, 0, 1, false, '困难钻石'],
      ['drop_ch3_hard_equipment', 'drop_chapter_3_diff_hard', '第三章困难奖励', 'multi', 'equipment', 'random', 3, 3, 0, 1, false, '困难装备'],
      ['drop_ch3_hard_gem', 'drop_chapter_3_diff_hard', '第三章困难奖励', 'multi', 'gem', 'random', 2, 3, 0, 1, false, '困难宝石'],
      ['drop_ch3_hard_bonus', 'drop_chapter_3_diff_hard', '第三章困难奖励', 'single', 'group', 'drop_group_progression_3', 1, 1, 100, 1, true, '终盘成长池'],
      ['drop_ch3_hard_ticket', 'drop_chapter_3_diff_hard', '第三章困难奖励', 'single', 'group', 'drop_group_ticket_high', 1, 1, 100, 1, true, '高阶门票'],
      ['drop_ch3_hell_gold', 'drop_chapter_3_diff_hell', '第三章地狱奖励', 'multi', 'item', 'gold', 5000, 6500, 0, 1, false, '金币'],
      ['drop_ch3_hell_diamond', 'drop_chapter_3_diff_hell', '第三章地狱奖励', 'multi', 'item', 'diamond', 170, 230, 0, 1, false, '地狱钻石'],
      ['drop_ch3_hell_equipment', 'drop_chapter_3_diff_hell', '第三章地狱奖励', 'multi', 'equipment', 'random', 3, 4, 0, 1, false, '地狱装备'],
      ['drop_ch3_hell_gem', 'drop_chapter_3_diff_hell', '第三章地狱奖励', 'multi', 'gem', 'random', 3, 3, 0, 1, false, '地狱宝石'],
      ['drop_ch3_hell_bonus', 'drop_chapter_3_diff_hell', '第三章地狱奖励', 'single', 'group', 'drop_group_progression_3', 2, 2, 100, 1, true, '双倍终盘成长池'],
      ['drop_ch3_hell_bond', 'drop_chapter_3_diff_hell', '第三章地狱奖励', 'multi', 'item', 'bondSeal', 2, 4, 0, 0.8, false, '羁绊印记'],
      ['drop_rating_s_diamond', 'drop_rating_s', 'S评分奖励', 'multi', 'item', 'diamond', 35, 55, 0, 1, false, 'S评分额外钻石'],
      ['drop_rating_s_equipment', 'drop_rating_s', 'S评分奖励', 'multi', 'equipment', 'random', 1, 1, 0, 1, false, 'S评分额外装备'],
      ['drop_rating_s_gem', 'drop_rating_s', 'S评分奖励', 'multi', 'gem', 'random', 1, 1, 0, 1, false, 'S评分额外宝石'],
      ['drop_rating_a_diamond', 'drop_rating_a', 'A评分奖励', 'multi', 'item', 'diamond', 18, 28, 0, 1, false, 'A评分额外钻石'],
      ['drop_rating_b_diamond', 'drop_rating_b', 'B评分奖励', 'multi', 'item', 'diamond', 8, 14, 0, 1, false, 'B评分额外钻石'],
    ],
    [22, 24, 18, 12, 12, 24, 10, 10, 10, 12, 10, 24],
  );

  writeStandardSheet(
    groupWs,
    ['id', 'groupId', 'itemId', 'minCount', 'maxCount', 'weight', 'label'],
    ['string', 'string', 'string', 'int', 'int', 'int', 'string'],
    ['条目ID', '掉落组ID', '道具ID', '最小数量', '最大数量', '权重', '备注'],
    [
      ['group_ticket_low_hero', 'drop_group_ticket_low', 'heroTicket', 1, 1, 45, '英雄券'],
      ['group_ticket_low_weapon', 'drop_group_ticket_low', 'weaponTicket', 1, 1, 35, '武器券'],
      ['group_ticket_low_merc', 'drop_group_ticket_low', 'mercTicket', 1, 1, 20, '佣兵券'],
      ['group_ticket_mid_hero', 'drop_group_ticket_mid', 'heroTicket', 1, 2, 40, '英雄券'],
      ['group_ticket_mid_weapon', 'drop_group_ticket_mid', 'weaponTicket', 1, 2, 35, '武器券'],
      ['group_ticket_mid_merc', 'drop_group_ticket_mid', 'mercTicket', 1, 2, 25, '佣兵券'],
      ['group_ticket_high_hero', 'drop_group_ticket_high', 'heroTicket', 2, 3, 36, '英雄券'],
      ['group_ticket_high_weapon', 'drop_group_ticket_high', 'weaponTicket', 2, 3, 34, '武器券'],
      ['group_ticket_high_merc', 'drop_group_ticket_high', 'mercTicket', 2, 3, 30, '佣兵券'],
      ['group_prog1_book', 'drop_group_progression_1', 'expBook', 2, 4, 45, '经验书'],
      ['group_prog1_star', 'drop_group_progression_1', 'starStone', 4, 8, 35, '升星石'],
      ['group_prog1_tent', 'drop_group_progression_1', 'tentManual', 1, 2, 20, '驻扎手册'],
      ['group_prog2_star', 'drop_group_progression_2', 'starStone', 8, 14, 42, '升星石'],
      ['group_prog2_refine', 'drop_group_progression_2', 'refineHammer', 1, 3, 28, '精炼锤'],
      ['group_prog2_shrine', 'drop_group_progression_2', 'shrineCrystal', 1, 2, 18, '神像结晶'],
      ['group_prog2_bond', 'drop_group_progression_2', 'bondSeal', 1, 2, 12, '羁绊印记'],
      ['group_prog3_star', 'drop_group_progression_3', 'starStone', 14, 22, 38, '升星石'],
      ['group_prog3_refine', 'drop_group_progression_3', 'refineHammer', 2, 4, 24, '精炼锤'],
      ['group_prog3_shrine', 'drop_group_progression_3', 'shrineCrystal', 2, 4, 18, '神像结晶'],
      ['group_prog3_bond', 'drop_group_progression_3', 'bondSeal', 2, 4, 20, '羁绊印记'],
    ],
    [22, 24, 20, 10, 10, 10, 16],
  );

  await wb.xlsx.writeFile(path.join(DATA_DIR, 'Drop.xlsx'));
}

async function writeUnitWorkbook(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Unit');

  writeStandardSheet(
    ws,
    ['id', 'name', 'unitType', 'quality', 'job', 'portraitResourceId', 'charResourceId', 'runCharResourceId', 'description'],
    ['string', 'string', 'string', 'string', 'string', 'string', 'string', 'string', 'string'],
    ['单位ID', '名称', '类型(hero/mercenary/enemy)', '品质', '职业', '头像资源ID', '站立资源ID', '跑动资源ID', '描述'],
    [
      ['unit_hero_shadow_knight', '暗影剑士', 'hero', 'SR', 'warrior', 'char_hero_shadow_knight', 'char_hero_shadow_knight', 'char_hero_shadow_knight_run', '默认初始英雄展示资源'],
      ['unit_hero_abyss_mage', '深渊法师', 'hero', 'SR', 'mage', 'char_hero_abyss_mage', 'char_hero_abyss_mage', 'char_hero_abyss_mage_run', '法师英雄展示资源'],
      ['unit_hero_blood_hunter', '血族猎人', 'hero', 'SR', 'ranger', 'char_hero_blood_hunter', 'char_hero_blood_hunter', 'char_hero_blood_hunter_run', '射手英雄展示资源'],
      ['unit_merc_wind_runner', '风行者', 'mercenary', 'R', 'all', 'char_merc_wind_runner', 'char_merc_wind_runner', 'char_merc_wind_runner_run', 'R品质佣兵'],
      ['unit_merc_hound_master', '猎犬师', 'mercenary', 'R', 'all', 'char_merc_hound_master', 'char_merc_hound_master', 'char_merc_hound_master_run', 'R品质佣兵'],
      ['unit_merc_stone_thrower', '投石手', 'mercenary', 'R', 'all', 'char_merc_stone_thrower', 'char_merc_stone_thrower', 'char_merc_stone_thrower_run', 'R品质佣兵'],
      ['unit_merc_iron_shield', '铁盾兵', 'mercenary', 'SR', 'warrior', 'char_merc_iron_shield', 'char_merc_iron_shield', 'char_merc_iron_shield_run', 'SR防御佣兵'],
      ['unit_merc_frost_archer', '寒冰射手', 'mercenary', 'SR', 'ranger', 'char_merc_frost_archer', 'char_merc_frost_archer', 'char_merc_frost_archer_run', 'SR射手佣兵'],
      ['unit_merc_shadow_assassin', '暗影刺客', 'mercenary', 'SR', 'all', 'char_merc_shadow_assassin', 'char_merc_shadow_assassin', 'char_merc_shadow_assassin_run', 'SR刺客佣兵'],
      ['unit_merc_brute_giant', '蛮力巨人', 'mercenary', 'SSR', 'warrior', 'char_merc_brute_giant', 'char_merc_brute_giant', 'char_merc_brute_giant_run', 'SSR巨人佣兵'],
      ['unit_mon_skeleton', '骷髅', 'enemy', 'normal', 'none', 'char_mon_skeleton', 'char_mon_skeleton', '', '第一章普通怪'],
      ['unit_mon_zombie', '僵尸', 'enemy', 'normal', 'none', 'char_mon_zombie', 'char_mon_zombie', '', '第一章普通怪'],
      ['unit_mon_treant', '树妖', 'enemy', 'normal', 'none', 'char_mon_treant', 'char_mon_treant', 'char_mon_treant_run', '第二章普通怪'],
      ['unit_mon_wolf', '狼人', 'enemy', 'normal', 'none', 'char_mon_wolf', 'char_mon_wolf', '', '第二章普通怪'],
      ['unit_mon_imp', '小恶魔', 'enemy', 'normal', 'none', 'char_mon_imp', 'char_mon_imp', 'char_mon_imp_run', '第三章普通怪'],
      ['unit_mon_golem', '石像鬼', 'enemy', 'elite', 'none', 'char_mon_golem', 'char_mon_golem', 'char_mon_golem_run', '第三章精英怪'],
      ['unit_mon_boss_bone_dragon', '骨龙', 'enemy', 'boss', 'none', 'char_mon_boss_bone_dragon', 'char_mon_boss_bone_dragon', 'char_mon_boss_bone_dragon_run', '第一章Boss'],
      ['unit_mon_boss_forest_king', '远古树精', 'enemy', 'boss', 'none', 'char_mon_boss_forest_king', 'char_mon_boss_forest_king', 'char_mon_boss_forest_king_run', '第二章Boss'],
      ['unit_mon_boss_dragon', '岩浆巨龙', 'enemy', 'boss', 'none', 'char_mon_boss_dragon', 'char_mon_boss_dragon', 'char_mon_boss_dragon_run', '第三章Boss'],
    ],
    [24, 16, 14, 10, 12, 22, 22, 22, 30],
  );

  await wb.xlsx.writeFile(path.join(DATA_DIR, 'Unit.xlsx'));
}

async function writeShopWorkbook(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const tabWs = wb.addWorksheet('ShopTab');
  const goodsWs = wb.addWorksheet('ShopGoods');

  writeStandardSheet(
    tabWs,
    ['id', 'name', 'description', 'icon', 'currencyIds', 'shelfKeys', 'refreshType', 'refreshCostItemId', 'refreshCostAmount', 'unlockCondition'],
    ['string', 'string', 'string', 'string', 'string[]', 'string[]', 'string', 'string', 'int', 'string'],
    ['页签ID', '名称', '描述', '图标资源/emoji', '顶部展示货币', '货架组ID列表', '刷新类型(none/daily/manual)', '手动刷新消耗货币', '手动刷新消耗', '解锁条件'],
    [
      ['shop_common', '常驻商店', '提供抽卡券、体力药和基础养成材料', '🏪', 'diamond;gold', 'shelf_ticket;shelf_growth;shelf_supply', 'daily', '', 0, 'default'],
      ['shop_progression', '成长商店', '提供神像、驻扎和精炼相关材料', '🧭', 'gold;diamond', 'shelf_refine;shelf_shrine;shelf_bond', 'manual', 'diamond', 30, 'clear_chapter_1'],
    ],
    [18, 16, 32, 12, 18, 32, 14, 16, 14, 18],
  );

  writeStandardSheet(
    goodsWs,
    ['id', 'groupId', 'tabId', 'itemId', 'itemCount', 'currencyItemId', 'price', 'sale', 'weight', 'dailyLimit', 'unlockCondition'],
    ['string', 'string', 'string', 'string', 'int', 'string', 'int', 'int', 'int', 'int', 'string'],
    ['商品ID', '货架组ID', '所属页签', '售卖道具ID', '数量', '消耗货币', '价格', '折扣百分比', '权重', '每日限购', '解锁条件'],
    [
      ['goods_ticket_hero', 'shelf_ticket', 'shop_common', 'heroTicket', 1, 'diamond', 180, 90, 40, 3, 'default'],
      ['goods_ticket_weapon', 'shelf_ticket', 'shop_common', 'weaponTicket', 1, 'diamond', 140, 93, 35, 3, 'default'],
      ['goods_ticket_merc', 'shelf_ticket', 'shop_common', 'mercTicket', 1, 'gold', 8800, 88, 25, 5, 'default'],
      ['goods_growth_book', 'shelf_growth', 'shop_common', 'expBook', 6, 'gold', 2400, 80, 50, 8, 'default'],
      ['goods_growth_star', 'shelf_growth', 'shop_common', 'starStone', 10, 'gold', 8200, 82, 30, 5, 'clear_chapter_1'],
      ['goods_growth_tent', 'shelf_growth', 'shop_common', 'tentManual', 3, 'gold', 4600, 85, 20, 4, 'default'],
      ['goods_supply_stamina', 'shelf_supply', 'shop_common', 'staminaPotion', 2, 'diamond', 45, 90, 55, 2, 'default'],
      ['goods_supply_shrine', 'shelf_supply', 'shop_common', 'shrineCrystal', 1, 'gold', 2000, 80, 20, 3, 'shrine_lv_1'],
      ['goods_supply_refine', 'shelf_supply', 'shop_common', 'refineHammer', 1, 'gold', 2800, 88, 25, 3, 'clear_chapter_2'],
      ['goods_refine_pack', 'shelf_refine', 'shop_progression', 'refineHammer', 3, 'diamond', 105, 88, 45, 2, 'clear_chapter_1'],
      ['goods_refine_star', 'shelf_refine', 'shop_progression', 'starStone', 20, 'gold', 14000, 78, 30, 4, 'clear_chapter_1'],
      ['goods_refine_weapon_ticket', 'shelf_refine', 'shop_progression', 'weaponTicket', 2, 'diamond', 260, 87, 25, 2, 'clear_chapter_2'],
      ['goods_shrine_crystal', 'shelf_shrine', 'shop_progression', 'shrineCrystal', 3, 'gold', 6600, 82, 55, 4, 'shrine_lv_1'],
      ['goods_shrine_bond', 'shelf_shrine', 'shop_progression', 'bondSeal', 1, 'diamond', 90, 90, 20, 2, 'clear_chapter_2'],
      ['goods_shrine_stamina', 'shelf_shrine', 'shop_progression', 'staminaPotion', 3, 'diamond', 60, 80, 25, 2, 'default'],
      ['goods_bond_mark', 'shelf_bond', 'shop_progression', 'bondSeal', 2, 'diamond', 160, 80, 40, 2, 'clear_chapter_2'],
      ['goods_bond_tent', 'shelf_bond', 'shop_progression', 'tentManual', 5, 'gold', 7200, 72, 35, 3, 'default'],
      ['goods_bond_hero_ticket', 'shelf_bond', 'shop_progression', 'heroTicket', 2, 'diamond', 320, 80, 25, 2, 'clear_chapter_3'],
    ],
    [24, 18, 18, 18, 10, 16, 10, 10, 10, 10, 18],
  );

  await wb.xlsx.writeFile(path.join(DATA_DIR, 'Shop.xlsx'));
}

async function writeTaskWorkbook(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const mainWs = wb.addWorksheet('TaskMain');
  const achieveWs = wb.addWorksheet('TaskAchievement');

  writeStandardSheet(
    mainWs,
    ['id', 'taskPost', 'behaviorType', 'targetCount', 'param1', 'param2', 'rewardItemIds', 'rewardAmounts', 'name', 'description', 'iconResourceId', 'jumpTarget', 'unlockCondition'],
    ['string', 'string', 'string', 'int', 'string', 'string', 'string[]', 'number[]', 'string', 'string', 'string', 'string', 'string'],
    ['任务ID', '前置任务ID', '行为类型', '目标数量', '参数1', '参数2', '奖励道具ID列表', '奖励数量列表', '任务名', '描述', '图标资源ID', '跳转目标', '解锁条件'],
    [
      ['task_main_001', '', 'clearDungeon', 1, 'chapter_1', '', 'gold;expBook', '1200;3', '首次远征', '完成1次副本挑战，建立基础养成循环', 'icon_item_bag', 'battle', 'default'],
      ['task_main_002', 'task_main_001', 'gachaPull', 3, '', '', 'mercTicket;gold', '2;1500', '补充兵员', '累计进行3次抽卡或招募', 'icon_item_bag', 'gacha', 'default'],
      ['task_main_003', 'task_main_002', 'upgradeWeaponStar', 1, '', '', 'starStone;gold', '12;2000', '武器强化', '成功完成1次武器升星', 'icon_item_bag', 'weapon', 'default'],
      ['task_main_004', 'task_main_003', 'forgeGem', 2, '', '', 'staminaPotion;gold', '1;2200', '镶嵌准备', '累计锻造2颗宝石', 'icon_item_bag', 'bag', 'default'],
      ['task_main_005', 'task_main_004', 'upgradeShrine', 1, '', '', 'shrineCrystal;diamond', '2;40', '神像祈愿', '将神像升到下一等级', 'icon_item_bag', 'shrine', 'shrine_lv_1'],
      ['task_main_006', 'task_main_005', 'upgradeTent', 1, '', '', 'tentManual;gold', '3;2600', '整备驻扎', '帐篷升级1次以提高驻扎转化', 'icon_item_bag', 'mercenary', 'default'],
    ],
    [18, 18, 18, 12, 14, 14, 24, 20, 16, 36, 18, 14, 18],
  );

  writeStandardSheet(
    achieveWs,
    ['id', 'category', 'taskPost', 'behaviorType', 'targetCount', 'param1', 'param2', 'rewardItemIds', 'rewardAmounts', 'name', 'description', 'iconResourceId', 'unlockCondition'],
    ['string', 'string', 'string', 'string', 'int', 'string', 'string', 'string[]', 'number[]', 'string', 'string', 'string', 'string'],
    ['成就ID', '分类(growth/combat/collection)', '前置成就ID', '行为类型', '目标数量', '参数1', '参数2', '奖励道具ID列表', '奖励数量列表', '标题', '描述', '图标资源ID', '解锁条件'],
    [
      ['task_ach_growth_001', 'growth', '', 'upgradeWeaponStar', 3, '', '', 'starStone;diamond', '30;60', '锻造学徒', '累计完成3次武器升星', 'icon_item_bag', 'default'],
      ['task_ach_growth_002', 'growth', 'task_ach_growth_001', 'upgradeWeaponStar', 8, '', '', 'refineHammer;diamond', '4;120', '锻造专家', '累计完成8次武器升星', 'icon_item_bag', 'default'],
      ['task_ach_combat_001', 'combat', '', 'clearDungeon', 5, '', '', 'gold;heroTicket', '5000;2', '清剿先锋', '累计完成5次副本挑战', 'icon_item_bag', 'default'],
      ['task_ach_combat_002', 'combat', 'task_ach_combat_001', 'clearDungeon', 15, '', '', 'gold;weaponTicket', '12000;3', '终局推进者', '累计完成15次副本挑战', 'icon_item_bag', 'default'],
      ['task_ach_collection_001', 'collection', '', 'gachaPull', 10, '', '', 'mercTicket;diamond', '5;80', '招募新血', '累计进行10次招募或抽卡', 'icon_item_bag', 'default'],
      ['task_ach_collection_002', 'collection', 'task_ach_collection_001', 'gachaPull', 30, '', '', 'bondSeal;diamond', '3;180', '命运交汇', '累计进行30次招募或抽卡', 'icon_item_bag', 'default'],
    ],
    [22, 14, 18, 18, 12, 14, 14, 24, 20, 18, 36, 18, 18],
  );

  await wb.xlsx.writeFile(path.join(DATA_DIR, 'Task.xlsx'));
}

async function main(): Promise<void> {
  await writeAttributeWorkbook();
  await writeDropWorkbook();
  await writeUnitWorkbook();
  await writeShopWorkbook();
  await writeTaskWorkbook();
  console.log('[OK] Foundation config workbooks generated');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});