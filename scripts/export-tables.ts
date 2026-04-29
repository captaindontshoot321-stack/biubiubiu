/**
 * 导表脚本 — 将 data_excel/*.xlsx 转换为 src/data/tables/*.ts
 *
 * 用法：
 *   npx tsx scripts/export-tables.ts           # 导出全部已注册的表
 *   npx tsx scripts/export-tables.ts Hero       # 仅导出指定表
 *
 * 表结构约定（每个 Sheet）：
 *   第 1 行：字段名（英文 camelCase）
 *   第 2 行：字段类型（int / float / string / boolean / int[] / float[] / string[]）
 *   第 3 行：中文注释
 *   第 4+ 行：数据
 *
 * 输出约定：
 *   - 文件名：kebab-case（hero-data.ts）
 *   - 常量名：UPPER_SNAKE_CASE（HERO_DATA）
 *   - 接口名：PascalCase + Row（HeroRow）
 *   - 主键为第一列，导出为 Record<string, XxxRow>
 */

import ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

// ESM 环境下的 __dirname 替代
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── 配置 ──────────────────────────────────────────

const DATA_EXCEL_DIR = path.resolve(__dirname, '..', 'data_excel');
const OUTPUT_DIR = path.resolve(__dirname, '..', 'src', 'data', 'tables');

/**
 * 表注册表 — 每个新的配表需要在这里注册
 *
 * name:      xlsx 文件名（不含扩展名），如 "Hero"
 * sheets:    要导出的 Sheet 名列表（null 表示导出全部可导出 Sheet）
 * outputFile: 输出文件名（不含扩展名），如 "hero-data"
 * constName:  导出常量名，如 "HERO_DATA"
 * interfaceName: 导出接口名，如 "HeroRow"
 */
interface TableEntry {
  name: string;
  sheets: string[] | null;
  outputFile: string;
  constName: string;
  interfaceName: string;
  format?: 'standard' | 'abConfig';
}

const TABLE_REGISTRY: TableEntry[] = [
  {
    name: 'Hero',
    sheets: ['Hero'],
    outputFile: 'hero-data',
    constName: 'HERO_DATA',
    interfaceName: 'HeroRow',
  },
  {
    name: 'Hero',
    sheets: ['LevelExp'],
    outputFile: 'level-exp-data',
    constName: 'LEVEL_EXP_DATA',
    interfaceName: 'LevelExpRow',
  },
  {
    name: 'Weapon',
    sheets: ['Weapon'],
    outputFile: 'weapon-data',
    constName: 'WEAPON_DATA',
    interfaceName: 'WeaponRow',
  },
  {
    name: 'Weapon',
    sheets: ['WeaponStar'],
    outputFile: 'weapon-star-data',
    constName: 'WEAPON_STAR_DATA',
    interfaceName: 'WeaponStarRow',
  },
  {
    name: 'Weapon',
    sheets: ['AffixPool'],
    outputFile: 'weapon-affix-data',
    constName: 'WEAPON_AFFIX_DATA',
    interfaceName: 'WeaponAffixRow',
  },
  {
    name: 'Monster',
    sheets: ['Monster'],
    outputFile: 'monster-data',
    constName: 'MONSTER_DATA',
    interfaceName: 'MonsterRow',
  },
  {
    name: 'Monster',
    sheets: ['SpawnRule'],
    outputFile: 'spawn-rule-data',
    constName: 'SPAWN_RULE_DATA',
    interfaceName: 'SpawnRuleRow',
  },
  {
    name: 'Skill',
    sheets: ['Skill'],
    outputFile: 'skill-data',
    constName: 'SKILL_DATA',
    interfaceName: 'SkillRow',
  },
  {
    name: 'Dungeon',
    sheets: ['Chapter'],
    outputFile: 'chapter-data',
    constName: 'CHAPTER_DATA',
    interfaceName: 'ChapterRow',
  },
  {
    name: 'Dungeon',
    sheets: ['Difficulty'],
    outputFile: 'difficulty-data',
    constName: 'DIFFICULTY_DATA',
    interfaceName: 'DifficultyRow',
  },
  {
    name: 'Dungeon',
    sheets: ['Milestone'],
    outputFile: 'milestone-data',
    constName: 'MILESTONE_DATA',
    interfaceName: 'MilestoneRow',
  },
  {
    name: 'Dungeon',
    sheets: ['ClearReward'],
    outputFile: 'dungeon-clear-reward-data',
    constName: 'DUNGEON_CLEAR_REWARD_DATA',
    interfaceName: 'DungeonClearRewardRow',
  },
  {
    name: 'Equipment',
    sheets: ['Slot'],
    outputFile: 'equip-slot-data',
    constName: 'EQUIP_SLOT_DATA',
    interfaceName: 'EquipSlotRow',
  },
  {
    name: 'Equipment',
    sheets: ['QualityTier'],
    outputFile: 'equip-quality-data',
    constName: 'EQUIP_QUALITY_DATA',
    interfaceName: 'EquipQualityRow',
  },
  {
    name: 'Equipment',
    sheets: ['SubStatPool'],
    outputFile: 'equip-substat-data',
    constName: 'EQUIP_SUBSTAT_DATA',
    interfaceName: 'EquipSubStatRow',
  },
  // ── Phase 2 ──
  {
    name: 'AbnormalState',
    sheets: ['AbnormalState'],
    outputFile: 'abnormal-state-data',
    constName: 'ABNORMAL_STATE_DATA',
    interfaceName: 'AbnormalStateRow',
  },
  {
    name: 'Mercenary',
    sheets: ['Mercenary'],
    outputFile: 'mercenary-data',
    constName: 'MERCENARY_DATA',
    interfaceName: 'MercenaryRow',
  },
  {
    name: 'Mercenary',
    sheets: ['StarUpgrade'],
    outputFile: 'mercenary-star-data',
    constName: 'MERCENARY_STAR_DATA',
    interfaceName: 'MercenaryStarRow',
  },
  {
    name: 'Gem',
    sheets: ['GemVariety'],
    outputFile: 'gem-variety-data',
    constName: 'GEM_VARIETY_DATA',
    interfaceName: 'GemVarietyRow',
  },
  {
    name: 'Gem',
    sheets: ['GemQuality'],
    outputFile: 'gem-quality-data',
    constName: 'GEM_QUALITY_DATA',
    interfaceName: 'GemQualityRow',
  },
  {
    name: 'Gem',
    sheets: ['SetAffix'],
    outputFile: 'gem-set-affix-data',
    constName: 'GEM_SET_AFFIX_DATA',
    interfaceName: 'GemSetAffixRow',
  },
  {
    name: 'Gacha',
    sheets: ['GachaPool'],
    outputFile: 'gacha-pool-data',
    constName: 'GACHA_POOL_DATA',
    interfaceName: 'GachaPoolRow',
  },
  {
    name: 'Gacha',
    sheets: ['RewardPool'],
    outputFile: 'gacha-reward-pool-data',
    constName: 'GACHA_REWARD_POOL_DATA',
    interfaceName: 'GachaRewardPoolRow',
  },
  {
    name: 'Gacha',
    sheets: ['Stamina'],
    outputFile: 'stamina-data',
    constName: 'STAMINA_DATA',
    interfaceName: 'StaminaRow',
  },
  {
    name: 'Item',
    sheets: ['Item'],
    outputFile: 'item-data',
    constName: 'ITEM_DATA',
    interfaceName: 'ItemRow',
  },
  {
    name: 'Attribute',
    sheets: ['Attribute'],
    outputFile: 'attribute-data',
    constName: 'ATTRIBUTE_DATA',
    interfaceName: 'AttributeRow',
  },
  {
    name: 'Drop',
    sheets: ['DropPack'],
    outputFile: 'drop-pack-data',
    constName: 'DROP_PACK_DATA',
    interfaceName: 'DropPackRow',
  },
  {
    name: 'Drop',
    sheets: ['DropGroup'],
    outputFile: 'drop-group-data',
    constName: 'DROP_GROUP_DATA',
    interfaceName: 'DropGroupRow',
  },
  {
    name: 'Unit',
    sheets: ['Unit'],
    outputFile: 'unit-data',
    constName: 'UNIT_DATA',
    interfaceName: 'UnitRow',
  },
  {
    name: 'Shop',
    sheets: ['ShopTab'],
    outputFile: 'shop-tab-data',
    constName: 'SHOP_TAB_DATA',
    interfaceName: 'ShopTabRow',
  },
  {
    name: 'Shop',
    sheets: ['ShopGoods'],
    outputFile: 'shop-goods-data',
    constName: 'SHOP_GOODS_DATA',
    interfaceName: 'ShopGoodsRow',
  },
  {
    name: 'Task',
    sheets: ['TaskMain'],
    outputFile: 'task-main-data',
    constName: 'TASK_MAIN_DATA',
    interfaceName: 'TaskMainRow',
  },
  {
    name: 'Task',
    sheets: ['TaskAchievement'],
    outputFile: 'task-achievement-data',
    constName: 'TASK_ACHIEVEMENT_DATA',
    interfaceName: 'TaskAchievementRow',
  },
  {
    name: 'Awakening',
    sheets: ['HeroBranch'],
    outputFile: 'awakening-branch-data',
    constName: 'AWAKENING_BRANCH_DATA',
    interfaceName: 'AwakeningBranchRow',
  },
  {
    name: 'Awakening',
    sheets: ['MercenaryBranch'],
    outputFile: 'mercenary-awakening-data',
    constName: 'MERCENARY_AWAKENING_DATA',
    interfaceName: 'MercenaryAwakeningRow',
  },
  {
    name: 'Bond',
    sheets: ['Bond'],
    outputFile: 'bond-data',
    constName: 'BOND_DATA',
    interfaceName: 'BondRow',
  },
  {
    name: 'Shrine',
    sheets: ['ShrineLevel'],
    outputFile: 'shrine-level-data',
    constName: 'SHRINE_LEVEL_DATA',
    interfaceName: 'ShrineLevelRow',
  },
  {
    name: 'Tent',
    sheets: ['TentLevel'],
    outputFile: 'tent-level-data',
    constName: 'TENT_LEVEL_DATA',
    interfaceName: 'TentLevelRow',
  },
  // ── 资源 AB 配置 ──
  {
    name: 'ABFileConfig',
    sheets: ['ABFileConfig_Skill'],
    outputFile: 'ab-file-config-skill-data',
    constName: 'AB_FILE_CONFIG_SKILL_DATA',
    interfaceName: 'ABFileConfigSkillRow',
    format: 'abConfig',
  },
  {
    name: 'ABFileConfig',
    sheets: ['ABFileConfig_Item'],
    outputFile: 'ab-file-config-item-data',
    constName: 'AB_FILE_CONFIG_ITEM_DATA',
    interfaceName: 'ABFileConfigItemRow',
    format: 'abConfig',
  },
  {
    name: 'ABFileConfig',
    sheets: ['ABFileConfig_Char'],
    outputFile: 'ab-file-config-char-data',
    constName: 'AB_FILE_CONFIG_CHAR_DATA',
    interfaceName: 'ABFileConfigCharRow',
    format: 'abConfig',
  },
];

// ── 类型映射 ──────────────────────────────────────

/** xlsx 类型标注 → TypeScript 类型字符串 */
function mapType(xlsxType: string): string {
  const t = xlsxType.trim().toLowerCase();
  switch (t) {
    case 'int':
    case 'float':
    case 'number':
      return 'number';
    case 'string':
    case 'text':
      return 'string';
    case 'boolean':
    case 'bool':
      return 'boolean';
    case 'int[]':
    case 'float[]':
    case 'number[]':
      return 'number[] | null';
    case 'string[]':
    case 'text[]':
      return 'string[] | null';
    default:
      console.warn(`  [WARN] 未知类型 "${xlsxType}"，默认为 string`);
      return 'string';
  }
}

/** 将 cell 值按类型解析 */
function parseValue(raw: ExcelJS.CellValue, tsType: string): unknown {
  if (raw === null || raw === undefined || raw === '') {
    switch (tsType) {
      case 'number': return 0;
      case 'boolean': return false;
      case 'string': return '';
      case 'number[] | null':
      case 'number[]':
      case 'string[] | null':
      case 'string[]': return null;
      default: return null;
    }
  }

  const str = String(raw).trim();

  if (str.toLowerCase() === 'empty') {
    return [];
  }

  switch (tsType) {
    case 'number':
      return Number(str) || 0;
    case 'boolean':
      return str === 'true' || str === '1' || str === 'TRUE';
    case 'string':
      return str;
    case 'number[]':
    case 'number[] | null':
      return str.split(';').map(s => Number(s.trim()) || 0);
    case 'string[]':
    case 'string[] | null':
      return str.split(';').map(s => s.trim());
    default:
      return str;
  }
}

// ── Sheet 导出判断 ─────────────────────────────────

/** 是否为可导出的 Sheet */
function isExportableSheet(sheetName: string): boolean {
  // 以 _ 开头的不导出
  if (sheetName.startsWith('_')) return false;
  // 全中文名的不导出
  if (/^[\u4e00-\u9fff]+$/.test(sheetName)) return false;
  return true;
}

// ── 核心导出逻辑 ───────────────────────────────────

async function exportTable(entry: TableEntry): Promise<boolean> {
  const xlsxPath = path.join(DATA_EXCEL_DIR, `${entry.name}.xlsx`);

  if (!fs.existsSync(xlsxPath)) {
    console.error(`  [ERROR] 文件不存在: ${xlsxPath}`);
    return false;
  }

  console.log(`  读取 ${entry.name}.xlsx ...`);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(xlsxPath);

  // 筛选要导出的 Sheet
  const sheetsToExport = workbook.worksheets.filter(ws => {
    if (!isExportableSheet(ws.name)) return false;
    if (entry.sheets !== null) {
      return entry.sheets.includes(ws.name);
    }
    return true;
  });

  if (sheetsToExport.length === 0) {
    console.error(`  [ERROR] 没有可导出的 Sheet`);
    return false;
  }

  // 逐 Sheet 导出（目前简化为合并到一个输出文件的第一个 Sheet）
  const sheet = sheetsToExport[0];
  console.log(`  处理 Sheet: ${sheet.name}`);

  const format = entry.format || 'standard';

  // 第 1 行：字段名
  const headerRow = sheet.getRow(1);
  const fields: string[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    fields[colNumber] = String(cell.value || '').trim();
  });

  const types: string[] = [];
  const comments: string[] = [];
  let dataStartRow = 4;

  if (format === 'standard') {
    // 第 2 行：类型
    const typeRow = sheet.getRow(2);
    typeRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      types[colNumber] = mapType(String(cell.value || 'string'));
    });

    // 第 3 行：注释
    const commentRow = sheet.getRow(3);
    commentRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      comments[colNumber] = String(cell.value || '').trim();
    });
  } else if (format === 'abConfig') {
    // ABFileConfig 结构：
    // 第1行 字段名
    // 第2行 备注/空列（不导出）
    // 第3行 导出标记（ALL/C）
    // 第4行 中文说明
    // 第5+行 数据
    for (let i = 1; i < fields.length; i++) {
      if (fields[i]) {
        types[i] = 'string';
      }
    }
    const commentRow = sheet.getRow(4);
    commentRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      comments[colNumber] = String(cell.value || '').trim();
    });
    dataStartRow = 5;
  }

  // 确定有效列范围
  const validCols = fields
    .map((f, i) => (f && String(f).trim() !== '' ? i : -1))
    .filter(i => i > 0);

  if (validCols.length === 0) {
    console.error(`  [ERROR] 没有有效字段`);
    return false;
  }

  const primaryKeyCol = validCols[0];

  // 生成 interface
  const interfaceLines: string[] = [];
  interfaceLines.push(`export interface ${entry.interfaceName} {`);
  for (const col of validCols) {
    const comment = comments[col] ? ` /** ${comments[col]} */` : '';
    interfaceLines.push(`${comment}`);
    interfaceLines.push(`  ${fields[col]}: ${types[col] || 'string'};`);
  }
  interfaceLines.push(`}`);

  // 收集数据行（第 4 行开始）
  const rows: Record<string, Record<string, unknown>> = {};
  let rowCount = 0;

  for (let r = dataStartRow; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const pkValue = row.getCell(primaryKeyCol).value;
    if (pkValue === null || pkValue === undefined || String(pkValue).trim() === '') {
      continue; // 主键为空则跳过
    }

    const pk = String(pkValue).trim();
    const record: Record<string, unknown> = {};

    for (const col of validCols) {
      const fieldName = fields[col];
      const tsType = types[col] || 'string';
      record[fieldName] = parseValue(row.getCell(col).value, tsType);
    }

    rows[pk] = record;
    rowCount++;
  }

  // 生成输出文件
  const outputPath = path.join(OUTPUT_DIR, `${entry.outputFile}.ts`);
  const lines: string[] = [];

  lines.push(`// Auto-generated from data_excel/${entry.name}.xlsx (Sheet: ${sheet.name}) — DO NOT EDIT`);
  lines.push(`// Generated at: ${new Date().toISOString()}`);
  lines.push(``);
  lines.push(interfaceLines.join('\n'));
  lines.push(``);
  lines.push(`export const ${entry.constName}: Record<string, ${entry.interfaceName}> = ${JSON.stringify(rows, null, 2)};`);
  lines.push(``);

  // 确保输出目录存在
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(outputPath, lines.join('\n'), 'utf-8');

  console.log(`  [OK] → ${path.relative(process.cwd(), outputPath)} (${rowCount} rows)`);
  return true;
}

// ── 主流程 ─────────────────────────────────────────

async function main() {
  console.log('');
  console.log('============================================');
  console.log('  7T King — 导表工具');
  console.log('============================================');
  console.log('');

  // 参数解析：可指定导出哪张表
  const filterName = process.argv[2];

  let tables = TABLE_REGISTRY;
  if (filterName) {
    tables = TABLE_REGISTRY.filter(t => t.name === filterName);
    if (tables.length === 0) {
      console.error(`[ERROR] 未找到注册表 "${filterName}"`);
      console.log(`已注册的表：${TABLE_REGISTRY.map(t => t.name).join(', ') || '(空)'}`);
      process.exit(1);
    }
  }

  if (tables.length === 0) {
    console.log('[INFO] TABLE_REGISTRY 为空，暂无配表需要导出。');
    console.log('[INFO] 请在 scripts/export-tables.ts 的 TABLE_REGISTRY 中注册新表。');
    console.log('');
    return;
  }

  console.log(`共 ${tables.length} 张表待导出：`);
  console.log('');

  let success = 0;
  let failed = 0;

  for (const entry of tables) {
    console.log(`[${success + failed + 1}/${tables.length}] ${entry.name}.xlsx`);
    const ok = await exportTable(entry);
    if (ok) success++;
    else failed++;
    console.log('');
  }

  console.log('--------------------------------------------');
  console.log(`完成：${success} 成功，${failed} 失败`);
  console.log('');

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
