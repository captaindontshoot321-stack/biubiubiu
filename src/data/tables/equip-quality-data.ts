// Auto-generated from data_excel/Equipment.xlsx (Sheet: QualityTier) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.240Z

export interface EquipQualityRow {
 /** ID */
  id: string;
 /** 品质名 */
  name: string;
 /** 颜色(hex) */
  color: string;
 /** 主属性倍率 */
  mainStatMultiplier: number;
 /** 副属性条数上限 */
  subStatCount: number;
 /** 掉落权重 */
  dropWeight: number;
}

export const EQUIP_QUALITY_DATA: Record<string, EquipQualityRow> = {
  "quality_white": {
    "id": "quality_white",
    "name": "白色",
    "color": "cccccc",
    "mainStatMultiplier": 1,
    "subStatCount": 0,
    "dropWeight": 50
  },
  "quality_green": {
    "id": "quality_green",
    "name": "绿色",
    "color": "44cc44",
    "mainStatMultiplier": 1.5,
    "subStatCount": 1,
    "dropWeight": 30
  },
  "quality_blue": {
    "id": "quality_blue",
    "name": "蓝色",
    "color": "4488ff",
    "mainStatMultiplier": 2.5,
    "subStatCount": 1,
    "dropWeight": 15
  },
  "quality_purple": {
    "id": "quality_purple",
    "name": "紫色",
    "color": "cc44ff",
    "mainStatMultiplier": 4,
    "subStatCount": 2,
    "dropWeight": 4
  },
  "quality_orange": {
    "id": "quality_orange",
    "name": "橙色",
    "color": "ff8800",
    "mainStatMultiplier": 6,
    "subStatCount": 2,
    "dropWeight": 1
  }
};
