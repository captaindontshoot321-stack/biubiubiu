import ExcelJS from 'exceljs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FILE_PATH = path.resolve(__dirname, '..', 'data_excel', 'ABFileConfig.xlsx');
const SHEET_NAME = 'ABFileConfig_Item';

const ENTRIES = [
  ['icon_gem_flame', 'item_gem_flame', 'assets/ab/item/icon_gem_flame.png'],
  ['icon_gem_sharp', 'item_gem_sharp', 'assets/ab/item/icon_gem_sharp.png'],
  ['icon_gem_rock', 'item_gem_rock', 'assets/ab/item/icon_gem_rock.png'],
  ['icon_gem_life', 'item_gem_life', 'assets/ab/item/icon_gem_life.png'],
  ['icon_gem_wind', 'item_gem_wind', 'assets/ab/item/icon_gem_wind.png'],
  ['icon_gem_spirit', 'item_gem_spirit', 'assets/ab/item/icon_gem_spirit.png'],
  ['icon_gem_gravity', 'item_gem_gravity', 'assets/ab/item/icon_gem_gravity.png'],
  ['icon_gem_spring', 'item_gem_spring', 'assets/ab/item/icon_gem_spring.png'],
  ['icon_gem_float', 'item_gem_float', 'assets/ab/item/icon_gem_float.png'],
  ['icon_gem_knockback', 'item_gem_knockback', 'assets/ab/item/icon_gem_knockback.png'],
  ['icon_gem_quake', 'item_gem_quake', 'assets/ab/item/icon_gem_quake.png'],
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