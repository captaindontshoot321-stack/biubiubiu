// Auto-generated from data_excel/Shop.xlsx (Sheet: ShopTab) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.316Z

export interface ShopTabRow {
 /** 页签ID */
  id: string;
 /** 名称 */
  name: string;
 /** 描述 */
  description: string;
 /** 图标资源/emoji */
  icon: string;
 /** 顶部展示货币 */
  currencyIds: string[] | null;
 /** 货架组ID列表 */
  shelfKeys: string[] | null;
 /** 刷新类型(none/daily/manual) */
  refreshType: string;
 /** 手动刷新消耗货币 */
  refreshCostItemId: string;
 /** 手动刷新消耗 */
  refreshCostAmount: number;
 /** 解锁条件 */
  unlockCondition: string;
}

export const SHOP_TAB_DATA: Record<string, ShopTabRow> = {
  "shop_common": {
    "id": "shop_common",
    "name": "常驻商店",
    "description": "提供抽卡券、体力药和基础养成材料",
    "icon": "🏪",
    "currencyIds": [
      "diamond",
      "gold"
    ],
    "shelfKeys": [
      "shelf_ticket",
      "shelf_growth",
      "shelf_supply"
    ],
    "refreshType": "daily",
    "refreshCostItemId": "",
    "refreshCostAmount": 0,
    "unlockCondition": "default"
  },
  "shop_progression": {
    "id": "shop_progression",
    "name": "成长商店",
    "description": "提供神像、驻扎和精炼相关材料",
    "icon": "🧭",
    "currencyIds": [
      "gold",
      "diamond"
    ],
    "shelfKeys": [
      "shelf_refine",
      "shelf_shrine",
      "shelf_bond"
    ],
    "refreshType": "manual",
    "refreshCostItemId": "diamond",
    "refreshCostAmount": 30,
    "unlockCondition": "clear_chapter_1"
  }
};
