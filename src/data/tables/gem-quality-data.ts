// Auto-generated from data_excel/Gem.xlsx (Sheet: GemQuality) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.266Z

export interface GemQualityRow {
 /** ID */
  id: string;
 /** 品质名 */
  name: string;
 /** 颜色名 */
  colorName: string;
 /** 属性倍率 */
  multiplier: number;
 /** 掉落权重 */
  dropWeight: number;
}

export const GEM_QUALITY_DATA: Record<string, GemQualityRow> = {
  "quality_rough": {
    "id": "quality_rough",
    "name": "粗糙",
    "colorName": "白色",
    "multiplier": 1,
    "dropWeight": 50
  },
  "quality_common": {
    "id": "quality_common",
    "name": "普通",
    "colorName": "绿色",
    "multiplier": 1.5,
    "dropWeight": 30
  },
  "quality_fine": {
    "id": "quality_fine",
    "name": "精良",
    "colorName": "蓝色",
    "multiplier": 2.2,
    "dropWeight": 15
  },
  "quality_excellent": {
    "id": "quality_excellent",
    "name": "优秀",
    "colorName": "紫色",
    "multiplier": 3,
    "dropWeight": 4
  },
  "quality_perfect": {
    "id": "quality_perfect",
    "name": "完美",
    "colorName": "橙色",
    "multiplier": 4,
    "dropWeight": 1
  },
  "quality_legendary": {
    "id": "quality_legendary",
    "name": "传说",
    "colorName": "红色",
    "multiplier": 5.5,
    "dropWeight": 0
  }
};
