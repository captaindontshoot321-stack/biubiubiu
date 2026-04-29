import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FILE_PATH = path.resolve(__dirname, '..', 'data_excel', 'ABFileConfig.xlsx');
const SHEET_NAME = 'ABFileConfig_Skill';

const ENTRIES = [
  ['icon_skill_weapon_sword_shield', 'skill_weapon_sword_shield', 'assets/ab/skill/skill_weapon_sword_shield.png'],
  ['icon_skill_weapon_greatsword', 'skill_weapon_greatsword', 'assets/ab/skill/skill_weapon_greatsword.png'],
  ['icon_skill_weapon_staff', 'skill_weapon_staff', 'assets/ab/skill/skill_weapon_staff.png'],
  ['icon_skill_weapon_tome', 'skill_weapon_tome', 'assets/ab/skill/skill_weapon_tome.png'],
  ['icon_skill_weapon_crossbow', 'skill_weapon_crossbow', 'assets/ab/skill/skill_weapon_crossbow.png'],
  ['icon_skill_weapon_longbow', 'skill_weapon_longbow', 'assets/ab/skill/skill_weapon_longbow.png'],
  ['icon_skill_rage_sword_storm', 'skill_rage_sword_storm', 'assets/ab/skill/skill_rage_sword_storm.png'],
  ['icon_skill_rage_meteor_rain', 'skill_rage_meteor_rain', 'assets/ab/skill/skill_rage_meteor_rain.png'],
  ['icon_skill_rage_arrow_rain', 'skill_rage_arrow_rain', 'assets/ab/skill/skill_rage_arrow_rain.png'],
] as const;

function findDataStartRow(worksheet: ExcelJS.Worksheet): number {
  for (let rowIndex = 1; rowIndex <= worksheet.rowCount; rowIndex++) {
    const firstCell = String(worksheet.getRow(rowIndex).getCell(1).value ?? '').trim().toLowerCase();
    if (firstCell === 'id') {
      return rowIndex + 3;
    }
  }
  return 4;
}

async function main() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);

  const worksheet = workbook.getWorksheet(SHEET_NAME);
  if (!worksheet) {
    throw new Error(`${SHEET_NAME} sheet not found in ${FILE_PATH}`);
  }

  const dataStartRow = findDataStartRow(worksheet);
  const existingRows = new Map<string, number>();
  for (let rowIndex = dataStartRow; rowIndex <= worksheet.rowCount; rowIndex++) {
    const id = String(worksheet.getRow(rowIndex).getCell(1).value ?? '').trim();
    if (id) {
      existingRows.set(id, rowIndex);
    }
  }

  const templateRow = worksheet.getRow(dataStartRow);

  for (const [id, name, assetPath] of ENTRIES) {
    const targetRowIndex = existingRows.get(id);
    if (targetRowIndex) {
      const row = worksheet.getRow(targetRowIndex);
      row.getCell(1).value = id;
      row.getCell(2).value = '';
      row.getCell(3).value = name;
      row.getCell(4).value = assetPath;
      row.commit();
      continue;
    }

    const row = worksheet.addRow([id, '', name, assetPath]);
    row.height = templateRow.height || 24;
    for (const columnIndex of [1, 2, 3, 4]) {
      const sourceCell = templateRow.getCell(columnIndex);
      const targetCell = row.getCell(columnIndex);
      targetCell.font = sourceCell.font ? { ...sourceCell.font } : undefined;
      targetCell.alignment = sourceCell.alignment ? { ...sourceCell.alignment } : undefined;
      targetCell.fill = sourceCell.fill ? { ...sourceCell.fill } : undefined;
      targetCell.border = sourceCell.border ? { ...sourceCell.border } : undefined;
    }
  }

  await workbook.xlsx.writeFile(FILE_PATH);
  console.log(`[OK] Synced ${ENTRIES.length} entries into ${SHEET_NAME}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});