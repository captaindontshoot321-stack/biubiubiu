import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Item.xlsx');

const HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } };
const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
const TYPE_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
const COMMENT_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
const CENTER: Partial<ExcelJS.Alignment> = { horizontal: 'center', vertical: 'middle' };

function style(ws: ExcelJS.Worksheet, dataRows: number) {
  [1, 2, 3].forEach(r => {
    ws.getRow(r).height = 24;
  });
  ws.getRow(1).eachCell({ includeEmpty: true }, c => { c.fill = HEADER_FILL; c.font = HEADER_FONT; c.alignment = CENTER; });
  ws.getRow(2).eachCell({ includeEmpty: true }, c => { c.fill = TYPE_FILL; c.alignment = CENTER; });
  ws.getRow(3).eachCell({ includeEmpty: true }, c => { c.fill = COMMENT_FILL; c.alignment = CENTER; });

  for (let r = 4; r <= 3 + dataRows; r++) {
    ws.getRow(r).height = 24;
    ws.getRow(r).eachCell({ includeEmpty: true }, c => { c.alignment = CENTER; });
    ws.getCell(r, 1).font = { bold: true, size: 10 };
  }

  ws.views = [{ state: 'frozen', ySplit: 3 }];
}

const BASE_ROWS: Array<Array<string | number | boolean>> = [
  ['diamond', '钻石', 'currency', 'premium', 'SSR', '💎', '高级货币，可用于抽卡、体力购买与部分商城兑换', 0, 0, false, '', 0, 'none', 'empty', 'default', 10],
  ['gold', '金币', 'currency', 'soft', 'R', '🪙', '基础货币，用于佣兵招募、商店购买和养成升级', 0, 0, false, '', 0, 'none', 'empty', 'default', 20],
  ['heroTicket', '英雄券', 'ticket', 'gacha', 'SR', '🎫', '用于英雄召唤', 9999, 0, false, 'diamond', 200, 'none', 'empty', 'default', 30],
  ['weaponTicket', '武器券', 'ticket', 'gacha', 'SR', '🎟️', '用于武器锻造', 9999, 0, false, 'diamond', 150, 'none', 'empty', 'default', 40],
  ['mercTicket', '佣兵券', 'ticket', 'gacha', 'SR', '🧾', '用于佣兵招募', 9999, 0, false, 'gold', 10000, 'none', 'empty', 'default', 50],
  ['expBook', '经验书', 'material', 'heroGrowth', 'R', '📘', '英雄成长材料', 9999, 0, false, 'gold', 500, 'none', 'empty', 'default', 60],
  ['starStone', '升星石', 'material', 'weaponGrowth', 'SR', '🔷', '武器升星材料', 9999, 0, false, 'gold', 1200, 'none', 'empty', 'default', 70],
  ['staminaPotion', '体力药剂', 'consumable', 'stamina', 'SR', '🧪', '使用后恢复20点体力', 999, 0, false, 'diamond', 50, 'stamina', '20', 'default', 80],
  ['shrineCrystal', '神像结晶', 'material', 'shrineGrowth', 'SR', '🔮', '用于神像相关成长与兑换', 9999, 0, false, 'gold', 2500, 'none', 'empty', 'shrine_lv_1', 90],
  ['tentManual', '驻扎手册', 'material', 'tentGrowth', 'SR', '📗', '帐篷建设和佣兵训练补给', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'default', 100],
  ['refineHammer', '精炼锤', 'material', 'weaponRefine', 'SR', '🔨', '用于武器词缀精炼的通用材料', 9999, 0, false, 'gold', 3200, 'none', 'empty', 'default', 110],
  ['bondSeal', '羁绊印记', 'material', 'bondGrowth', 'SSR', '🪢', '用于羁绊和觉醒相关节点消耗', 9999, 0, false, 'diamond', 120, 'none', 'empty', 'default', 120],
];

const GEM_ITEM_ROWS: Array<Array<string | number | boolean>> = [
  ['item_gem_flame', '烈焰石', 'material', 'gem', 'SR', 'icon_gem_flame', '攻击向三角宝石，用于提供固定攻击力。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 200],
  ['item_gem_sharp', '锋锐石', 'material', 'gem', 'SR', 'icon_gem_sharp', '攻击向三角宝石，用于提供异常触发率。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 201],
  ['item_gem_rock', '磐石', 'material', 'gem', 'SR', 'icon_gem_rock', '防御向菱形宝石，用于提供固定防御力。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 202],
  ['item_gem_life', '生命石', 'material', 'gem', 'SR', 'icon_gem_life', '防御向菱形宝石，用于提供固定生命值。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 203],
  ['item_gem_wind', '疾风石', 'material', 'gem', 'SR', 'icon_gem_wind', '功能向五角宝石，用于提供移动速度。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 204],
  ['item_gem_spirit', '聚灵石', 'material', 'gem', 'SR', 'icon_gem_spirit', '功能向五角宝石，用于提升经验获取。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 205],
  ['item_gem_gravity', '引力石', 'material', 'gem', 'SR', 'icon_gem_gravity', '功能向五角宝石，用于提升拾取范围。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 206],
  ['item_gem_spring', '回春石', 'material', 'gem', 'SR', 'icon_gem_spring', '功能向五角宝石，用于提供生命恢复。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_1', 207],
  ['item_gem_float', '浮空石', 'material', 'gem', 'SR', 'icon_gem_float', '异常向六角宝石，用于提供浮空触发率。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_2', 208],
  ['item_gem_knockback', '击退石', 'material', 'gem', 'SR', 'icon_gem_knockback', '异常向六角宝石，用于提供击退触发率。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_2', 209],
  ['item_gem_quake', '震地石', 'material', 'gem', 'SR', 'icon_gem_quake', '异常向六角宝石，用于提供倒地触发率。', 9999, 0, false, 'gold', 1800, 'none', 'empty', 'clear_chapter_2', 210],
];

async function main() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Item');

  ws.addRow([
    'id',
    'name',
    'category',
    'subCategory',
    'quality',
    'icon',
    'description',
    'stackLimit',
    'dailyLimit',
    'autoUse',
    'priceItemId',
    'priceAmount',
    'useType',
    'useParams',
    'unlockCondition',
    'sortOrder',
  ]);
  ws.addRow([
    'string',
    'string',
    'string',
    'string',
    'string',
    'string',
    'string',
    'int',
    'int',
    'boolean',
    'string',
    'int',
    'string',
    'string[]',
    'string',
    'int',
  ]);
  ws.addRow([
    'ID',
    '名称',
    '大类',
    '子类',
    '品质',
    '图标资源/emoji',
    '描述',
    '堆叠上限(0=无限)',
    '日限购/限获(0=无限)',
    '是否自动使用',
    '商店默认价格货币ID',
    '商店默认价格',
    '使用类型',
    '使用参数(;分隔)',
    '解锁条件',
    '排序',
  ]);

  const rows = [...BASE_ROWS, ...GEM_ITEM_ROWS];

  rows.forEach(row => ws.addRow(row));
  [18, 16, 14, 16, 10, 12, 34, 14, 14, 12, 14, 12, 14, 18, 18, 10].forEach((w, i) => ws.getColumn(i + 1).width = w);
  style(ws, rows.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Item.xlsx -> ${OUTPUT}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
