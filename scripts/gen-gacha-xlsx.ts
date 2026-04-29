/**
 * 生成 Gacha.xlsx 策划配置表
 *
 * 借鉴旧项目的转盘-Gacha结构：
 * - GachaPool：池级别配置（消耗 / 保底 / 主题色 / 轮盘格数）
 * - RewardPool：奖励条目配置（奖励类型 / ID / 权重 / 稀有度 / 显示文案）
 * - Stamina：体力系统配置
 */

import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename2 = fileURLToPath(import.meta.url);
const __dirname2 = path.dirname(__filename2);
const OUTPUT = path.resolve(__dirname2, '..', 'data_excel', 'Gacha.xlsx');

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

  // ═══ Sheet 1: GachaPool ═══
  const ws1 = wb.addWorksheet('GachaPool');

  ws1.addRow([
    'id', 'name', 'singleCostType', 'singleCostAmount',
    'tenCostType', 'tenCostAmount', 'tenGuarantee',
    'rateR', 'rateSR', 'rateSSR', 'rateUR',
    'pityCount', 'pityResult', 'segmentCount', 'themeColor',
  ]);
  ws1.addRow([
    'string', 'string', 'string', 'int',
    'string', 'int', 'string',
    'float', 'float', 'float', 'float',
    'int', 'string', 'int', 'string',
  ]);
  ws1.addRow([
    'ID', '池名', '单抽货币类型', '单抽消耗',
    '十连货币类型', '十连消耗', '十连保底',
    'R概率', 'SR概率', 'SSR概率', 'UR概率',
    '保底抽数', '保底结果', '轮盘格数', '主题色',
  ]);

  const pools = [
    ['pool_hero', '英雄召唤', 'diamond', 200, 'diamond', 1800, 'SR以上×1', 0.50, 0.35, 0.12, 0.03, 60, '高品质英雄/钻石', 8, '#6C5CE7'],
    ['pool_weapon', '武器锻造', 'diamond', 150, 'diamond', 1350, 'SR以上×1', 0.55, 0.30, 0.12, 0.03, 40, '高品质武器/升星石', 8, '#E67E22'],
    ['pool_mercenary', '佣兵招募', 'gold', 10000, 'gold', 90000, 'SR以上×1', 0.75, 0.20, 0.05, 0, 0, '', 8, '#16A085'],
  ];
  for (const row of pools) ws1.addRow(row);

  [16, 12, 14, 12, 14, 12, 14, 8, 8, 8, 8, 10, 18, 10, 12].forEach((w, i) => { ws1.getColumn(i + 1).width = w; });
  style(ws1, pools.length);

  // ═══ Sheet 2: RewardPool ═══
  const wsReward = wb.addWorksheet('RewardPool');

  wsReward.addRow([
    'id', 'poolId', 'rewardType', 'rewardId', 'rewardAmount', 'weight', 'quality', 'label', 'icon'
  ]);
  wsReward.addRow([
    'string', 'string', 'string', 'string', 'int', 'int', 'string', 'string', 'string'
  ]);
  wsReward.addRow([
    'ID', '所属池', '奖励类型(resource/hero/weapon/mercenary)', '奖励ID', '数量', '权重', '品质', '展示文案', '图标'
  ]);

  const rewards = [
    ['hero_shadow_knight', 'pool_hero', 'hero', 'hero_shadow_knight', 1, 22, 'SR', '暗影剑士', '⚔️'],
    ['hero_abyss_mage', 'pool_hero', 'hero', 'hero_abyss_mage', 1, 22, 'SR', '深渊法师', '🔮'],
    ['hero_blood_hunter', 'pool_hero', 'hero', 'hero_blood_hunter', 1, 22, 'SR', '血族猎人', '🏹'],
    ['hero_diamond_small', 'pool_hero', 'resource', 'diamond', 120, 18, 'R', '钻石 x120', '💎'],
    ['hero_diamond_big', 'pool_hero', 'resource', 'diamond', 300, 8, 'SSR', '钻石 x300', '✨'],
    ['hero_ticket_bonus', 'pool_hero', 'resource', 'heroTicket', 2, 8, 'R', '英雄券 x2', '🎫'],

    ['weapon_sword_shield', 'pool_weapon', 'weapon', 'weapon_sword_shield', 1, 18, 'SR', '剑盾', '🛡️'],
    ['weapon_greatsword', 'pool_weapon', 'weapon', 'weapon_greatsword', 1, 18, 'SR', '大剑', '🗡️'],
    ['weapon_staff', 'pool_weapon', 'weapon', 'weapon_staff', 1, 14, 'SR', '法杖', '🪄'],
    ['weapon_crossbow', 'pool_weapon', 'weapon', 'weapon_crossbow', 1, 14, 'SR', '十字弩', '🏹'],
    ['weapon_starstone_small', 'pool_weapon', 'resource', 'starStone', 15, 22, 'R', '升星石 x15', '🔷'],
    ['weapon_starstone_big', 'pool_weapon', 'resource', 'starStone', 40, 10, 'SSR', '升星石 x40', '💠'],
    ['weapon_ticket_bonus', 'pool_weapon', 'resource', 'weaponTicket', 2, 4, 'R', '武器券 x2', '🎟️'],

    ['merc_wind_runner', 'pool_mercenary', 'mercenary', 'merc_wind_runner', 1, 18, 'R', '风行者', '🌪️'],
    ['merc_hound_master', 'pool_mercenary', 'mercenary', 'merc_hound_master', 1, 18, 'R', '猎犬师', '🐺'],
    ['merc_stone_thrower', 'pool_mercenary', 'mercenary', 'merc_stone_thrower', 1, 18, 'R', '投石手', '🪨'],
    ['merc_iron_shield', 'pool_mercenary', 'mercenary', 'merc_iron_shield', 1, 12, 'SR', '铁盾兵', '🛡️'],
    ['merc_frost_archer', 'pool_mercenary', 'mercenary', 'merc_frost_archer', 1, 12, 'SR', '寒冰射手', '❄️'],
    ['merc_shadow_assassin', 'pool_mercenary', 'mercenary', 'merc_shadow_assassin', 1, 12, 'SR', '暗影刺客', '🗡️'],
    ['merc_warhammer_knight', 'pool_mercenary', 'mercenary', 'merc_warhammer_knight', 1, 12, 'SR', '重锤骑士', '🔨'],
    ['merc_elf_archer', 'pool_mercenary', 'mercenary', 'merc_elf_archer', 1, 12, 'SR', '精灵弓手', '🏹'],
    ['merc_thunder_mage', 'pool_mercenary', 'mercenary', 'merc_thunder_mage', 1, 12, 'SR', '雷霆法师', '⚡'],
    ['merc_brute_giant', 'pool_mercenary', 'mercenary', 'merc_brute_giant', 1, 7, 'SSR', '蛮力巨人', '🪓'],
    ['merc_flame_herald', 'pool_mercenary', 'mercenary', 'merc_flame_herald', 1, 7, 'SSR', '炎魔使者', '🔥'],
    ['merc_holy_priest', 'pool_mercenary', 'mercenary', 'merc_holy_priest', 1, 7, 'SSR', '圣光牧师', '✨'],
    ['merc_wolf_rider', 'pool_mercenary', 'mercenary', 'merc_wolf_rider', 1, 7, 'SSR', '狂暴狼骑', '🐾'],
    ['merc_poison_mage', 'pool_mercenary', 'mercenary', 'merc_poison_mage', 1, 7, 'SSR', '毒雾术士', '☠️'],
    ['merc_eagle_hunter', 'pool_mercenary', 'mercenary', 'merc_eagle_hunter', 1, 7, 'SSR', '鹰眼猎手', '🦅'],
    ['merc_undead_knight', 'pool_mercenary', 'mercenary', 'merc_undead_knight', 1, 7, 'SSR', '亡灵骑士', '💀'],
    ['merc_shadow_mage', 'pool_mercenary', 'mercenary', 'merc_shadow_mage', 1, 7, 'SSR', '暗影法师', '🌑'],
    ['merc_blood_slayer', 'pool_mercenary', 'mercenary', 'merc_blood_slayer', 1, 7, 'SSR', '血刃杀手', '🩸'],
    ['merc_gold_small', 'pool_mercenary', 'resource', 'gold', 12000, 12, 'R', '金币 x12000', '🪙'],
    ['merc_gold_big', 'pool_mercenary', 'resource', 'gold', 30000, 4, 'SSR', '金币 x30000', '💰'],
  ];
  for (const row of rewards) wsReward.addRow(row);

  [22, 14, 18, 20, 12, 10, 10, 18, 10].forEach((w, i) => { wsReward.getColumn(i + 1).width = w; });
  style(wsReward, rewards.length);

  // ═══ Sheet 3: Stamina ═══
  const ws2 = wb.addWorksheet('Stamina');

  ws2.addRow([
    'id', 'name', 'value',
  ]);
  ws2.addRow([
    'string', 'string', 'int',
  ]);
  ws2.addRow([
    'ID', '配置项名称', '值',
  ]);

  const stamina = [
    ['sta_max',       '体力上限',           100],
    ['sta_regen_interval', '自然恢复间隔(秒)', 300],
    ['sta_regen_amount',   '每次恢复量',       1],
    ['sta_daily_free',     '每日免费领取',     50],
    ['sta_daily_free_times','免费领取次数',    2],
    ['sta_ad_bonus',       '广告获取',         20],
    ['sta_ad_times',       '广告次数/天',      3],
    ['sta_diamond_cost',   '钻石购买单价',     50],
    ['sta_diamond_amount', '钻石购买量',       60],
  ];
  for (const row of stamina) ws2.addRow(row);

  [22, 18, 10].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });
  style(ws2, stamina.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Gacha.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
