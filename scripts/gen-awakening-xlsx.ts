import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'data_excel', 'Awakening.xlsx');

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

  const heroWs = wb.addWorksheet('HeroBranch');
  heroWs.addRow(['id', 'heroId', 'name', 'rollWeight', 'attackPct', 'hpPct', 'defensePct', 'moveSpeedFlat', 'rageSkillMultiplier', 'description']);
  heroWs.addRow(['string', 'string', 'string', 'int', 'float', 'float', 'float', 'int', 'float', 'string']);
  heroWs.addRow(['ID', '英雄ID', '分支名称', '随机权重', '攻击百分比', '生命百分比', '防御百分比', '移速固定值', '怒气技倍率', '效果说明']);

  const heroRows = [
    ['awak_shadow_fury', 'hero_shadow_knight', '影刃觉醒', 50, 0.20, 0.05, 0, 8, 1.20, '高攻击与更强怒气斩击'],
    ['awak_shadow_guard', 'hero_shadow_knight', '夜幕守护', 35, 0.08, 0.18, 0.15, 0, 1.10, '攻防均衡，偏向生存'],
    ['awak_shadow_divine', 'hero_shadow_knight', '深渊神选', 15, 0.28, 0.12, 0.08, 12, 1.35, '神性强化，全面提升'],
    ['awak_mage_burst', 'hero_abyss_mage', '虚空共鸣', 50, 0.22, 0, 0, 6, 1.25, '爆发法伤增强'],
    ['awak_mage_barrier', 'hero_abyss_mage', '暗域壁垒', 35, 0.10, 0.16, 0.12, 0, 1.12, '提高站场能力'],
    ['awak_mage_divine', 'hero_abyss_mage', '星渊神启', 15, 0.30, 0.10, 0.08, 10, 1.40, '神性法术觉醒'],
    ['awak_hunter_blood', 'hero_blood_hunter', '猩红追猎', 50, 0.18, 0.08, 0, 14, 1.22, '移速与输出并重'],
    ['awak_hunter_predator', 'hero_blood_hunter', '狩魂本能', 35, 0.12, 0.12, 0.10, 10, 1.15, '稳定强化追击'],
    ['awak_hunter_divine', 'hero_blood_hunter', '月蚀神裔', 15, 0.26, 0.12, 0.06, 18, 1.38, '神性猎杀形态'],
  ];
  for (const row of heroRows) heroWs.addRow(row);
  [20, 20, 16, 10, 10, 10, 10, 10, 12, 26].forEach((w, i) => { heroWs.getColumn(i + 1).width = w; });
  style(heroWs, heroRows.length);

  const mercWs = wb.addWorksheet('MercenaryBranch');
  mercWs.addRow(['id', 'mercenaryId', 'name', 'rollWeight', 'statBonusPct', 'skillDamagePct', 'grantRateBonus', 'extraHits', 'description']);
  mercWs.addRow(['string', 'string', 'string', 'int', 'float', 'float', 'float', 'int', 'string']);
  mercWs.addRow(['ID', '佣兵ID', '分支名称', '随机权重', '全属性加成', '登场技额外倍率', '异常赋予额外概率', '额外追击次数', '效果说明']);

  const mercRows = [
    ['merc_awak_wind_blade', 'merc_wind_runner', '疾风战魂', 60, 0.30, 0.22, 0.05, 1, '强化旋风追击，偏输出'],
    ['merc_awak_wind_guard', 'merc_wind_runner', '青岚庇护', 40, 0.35, 0.10, 0.03, 2, '持续支援，追击次数更多'],
    ['merc_awak_hound_fang', 'merc_hound_master', '猎月獠牙', 60, 0.30, 0.24, 0.04, 1, '突袭伤害提高，倒地更稳定'],
    ['merc_awak_hound_pack', 'merc_hound_master', '群猎号令', 40, 0.32, 0.12, 0.05, 2, '支援型强化，连锁更容易触发'],
    ['merc_awak_stone_break', 'merc_stone_thrower', '碎岩怒啸', 60, 0.30, 0.26, 0.05, 1, '巨石伤害和击退强化'],
    ['merc_awak_stone_wall', 'merc_stone_thrower', '山岳守望', 40, 0.38, 0.08, 0.03, 2, '防守支援向，驻扎收益更高'],
    ['merc_awak_iron_wall', 'merc_iron_shield', '钢垒战意', 60, 0.34, 0.18, 0.05, 1, '护盾反击与击退强化'],
    ['merc_awak_iron_guard', 'merc_iron_shield', '守御军魂', 40, 0.40, 0.10, 0.03, 2, '更厚驻扎增益与群体护持'],
    ['merc_awak_frost_burst', 'merc_frost_archer', '霜华骤雨', 60, 0.30, 0.24, 0.04, 1, '箭雨爆发更强'],
    ['merc_awak_frost_support', 'merc_frost_archer', '寒星援护', 40, 0.34, 0.12, 0.05, 2, '更稳定的浮空连携'],
    ['merc_awak_shadow_kill', 'merc_shadow_assassin', '绝影诛杀号', 60, 0.32, 0.25, 0.04, 1, '斩杀爆发路线'],
    ['merc_awak_shadow_help', 'merc_shadow_assassin', '夜幕援袭', 40, 0.34, 0.12, 0.05, 2, '追击和支援强化'],
    ['merc_awak_hammer_break', 'merc_warhammer_knight', '裂地战锤', 60, 0.33, 0.24, 0.05, 1, '震地与倒地增强'],
    ['merc_awak_hammer_hold', 'merc_warhammer_knight', '堡垒援阵', 40, 0.40, 0.10, 0.03, 2, '坦向驻扎强化'],
    ['merc_awak_elf_pierce', 'merc_elf_archer', '森语穿云', 60, 0.30, 0.22, 0.04, 1, '穿透箭幕更密集'],
    ['merc_awak_elf_wind', 'merc_elf_archer', '逐风灵弦', 40, 0.34, 0.10, 0.05, 2, '频繁触发击退与追击'],
    ['merc_awak_thunder_chain', 'merc_thunder_mage', '雷殛回响', 60, 0.32, 0.24, 0.05, 1, '闪电链爆发强化'],
    ['merc_awak_thunder_field', 'merc_thunder_mage', '感电法环', 40, 0.36, 0.10, 0.04, 2, '支援控场更稳定'],
    ['merc_awak_brute_crush', 'merc_brute_giant', '山崩巨怒', 60, 0.36, 0.28, 0.05, 1, '大范围重击路线'],
    ['merc_awak_brute_hold', 'merc_brute_giant', '巨灵守望', 40, 0.42, 0.12, 0.04, 2, '更强驻扎与连锁支援'],
    ['merc_awak_flame_burst', 'merc_flame_herald', '炎狱君临', 60, 0.35, 0.28, 0.05, 1, '火焰爆发更高'],
    ['merc_awak_flame_aid', 'merc_flame_herald', '焰痕庇佑', 40, 0.40, 0.10, 0.04, 2, '浮空支援和持续伤害增强'],
    ['merc_awak_holy_judge', 'merc_holy_priest', '圣裁光辉', 60, 0.32, 0.22, 0.05, 1, '治疗与惩戒并重'],
    ['merc_awak_holy_guard', 'merc_holy_priest', '神佑赞歌', 40, 0.42, 0.10, 0.03, 2, '更偏长期支援'],
    ['merc_awak_wolf_raid', 'merc_wolf_rider', '狂狼撕袭', 60, 0.34, 0.26, 0.05, 1, '高速突袭路线'],
    ['merc_awak_wolf_pack', 'merc_wolf_rider', '群狼号角', 40, 0.38, 0.10, 0.04, 2, '支援连携更强'],
    ['merc_awak_poison_mist', 'merc_poison_mage', '蚀骨毒云', 60, 0.33, 0.27, 0.05, 1, '毒伤持续强化'],
    ['merc_awak_poison_field', 'merc_poison_mage', '瘴域扶持', 40, 0.40, 0.10, 0.04, 2, '群体支援向'],
    ['merc_awak_eagle_shot', 'merc_eagle_hunter', '鹰袭绝狙', 60, 0.35, 0.28, 0.05, 1, '狙击极限爆发'],
    ['merc_awak_eagle_watch', 'merc_eagle_hunter', '天穹猎视', 40, 0.38, 0.10, 0.04, 2, '持续压制与协防'],
    ['merc_awak_undead_charge', 'merc_undead_knight', '亡魂铁骑', 60, 0.35, 0.26, 0.05, 1, '冲锋与倒地强化'],
    ['merc_awak_undead_guard', 'merc_undead_knight', '冥域护主', 40, 0.42, 0.10, 0.03, 2, '防守援护路线'],
    ['merc_awak_shadow_void', 'merc_shadow_mage', '虚狱黑潮', 60, 0.34, 0.28, 0.05, 1, '牢笼伤害显著提高'],
    ['merc_awak_shadow_night', 'merc_shadow_mage', '夜潮共鸣', 40, 0.39, 0.10, 0.04, 2, '控制链更加稳定'],
    ['merc_awak_blood_edge', 'merc_blood_slayer', '绯刃狂舞', 60, 0.35, 0.27, 0.05, 1, '飞刃爆发路线'],
    ['merc_awak_blood_hunt', 'merc_blood_slayer', '赤月追命', 40, 0.39, 0.10, 0.04, 2, '支援型追猎路线'],
  ];
  for (const row of mercRows) mercWs.addRow(row);
  [24, 20, 16, 10, 12, 12, 14, 10, 28].forEach((w, i) => { mercWs.getColumn(i + 1).width = w; });
  style(mercWs, mercRows.length);

  await wb.xlsx.writeFile(OUTPUT);
  console.log(`[OK] Awakening.xlsx → ${OUTPUT}`);
}

main().catch(err => { console.error(err); process.exit(1); });
