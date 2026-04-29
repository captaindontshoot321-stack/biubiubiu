// Auto-generated from data_excel/Shop.xlsx (Sheet: ShopGoods) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.320Z

export interface ShopGoodsRow {
 /** 商品ID */
  id: string;
 /** 货架组ID */
  groupId: string;
 /** 所属页签 */
  tabId: string;
 /** 售卖道具ID */
  itemId: string;
 /** 数量 */
  itemCount: number;
 /** 消耗货币 */
  currencyItemId: string;
 /** 价格 */
  price: number;
 /** 折扣百分比 */
  sale: number;
 /** 权重 */
  weight: number;
 /** 每日限购 */
  dailyLimit: number;
 /** 解锁条件 */
  unlockCondition: string;
}

export const SHOP_GOODS_DATA: Record<string, ShopGoodsRow> = {
  "goods_ticket_hero": {
    "id": "goods_ticket_hero",
    "groupId": "shelf_ticket",
    "tabId": "shop_common",
    "itemId": "heroTicket",
    "itemCount": 1,
    "currencyItemId": "diamond",
    "price": 180,
    "sale": 90,
    "weight": 40,
    "dailyLimit": 3,
    "unlockCondition": "default"
  },
  "goods_ticket_weapon": {
    "id": "goods_ticket_weapon",
    "groupId": "shelf_ticket",
    "tabId": "shop_common",
    "itemId": "weaponTicket",
    "itemCount": 1,
    "currencyItemId": "diamond",
    "price": 140,
    "sale": 93,
    "weight": 35,
    "dailyLimit": 3,
    "unlockCondition": "default"
  },
  "goods_ticket_merc": {
    "id": "goods_ticket_merc",
    "groupId": "shelf_ticket",
    "tabId": "shop_common",
    "itemId": "mercTicket",
    "itemCount": 1,
    "currencyItemId": "gold",
    "price": 8800,
    "sale": 88,
    "weight": 25,
    "dailyLimit": 5,
    "unlockCondition": "default"
  },
  "goods_growth_book": {
    "id": "goods_growth_book",
    "groupId": "shelf_growth",
    "tabId": "shop_common",
    "itemId": "expBook",
    "itemCount": 6,
    "currencyItemId": "gold",
    "price": 2400,
    "sale": 80,
    "weight": 50,
    "dailyLimit": 8,
    "unlockCondition": "default"
  },
  "goods_growth_star": {
    "id": "goods_growth_star",
    "groupId": "shelf_growth",
    "tabId": "shop_common",
    "itemId": "starStone",
    "itemCount": 10,
    "currencyItemId": "gold",
    "price": 8200,
    "sale": 82,
    "weight": 30,
    "dailyLimit": 5,
    "unlockCondition": "clear_chapter_1"
  },
  "goods_growth_tent": {
    "id": "goods_growth_tent",
    "groupId": "shelf_growth",
    "tabId": "shop_common",
    "itemId": "tentManual",
    "itemCount": 3,
    "currencyItemId": "gold",
    "price": 4600,
    "sale": 85,
    "weight": 20,
    "dailyLimit": 4,
    "unlockCondition": "default"
  },
  "goods_supply_stamina": {
    "id": "goods_supply_stamina",
    "groupId": "shelf_supply",
    "tabId": "shop_common",
    "itemId": "staminaPotion",
    "itemCount": 2,
    "currencyItemId": "diamond",
    "price": 45,
    "sale": 90,
    "weight": 55,
    "dailyLimit": 2,
    "unlockCondition": "default"
  },
  "goods_supply_shrine": {
    "id": "goods_supply_shrine",
    "groupId": "shelf_supply",
    "tabId": "shop_common",
    "itemId": "shrineCrystal",
    "itemCount": 1,
    "currencyItemId": "gold",
    "price": 2000,
    "sale": 80,
    "weight": 20,
    "dailyLimit": 3,
    "unlockCondition": "shrine_lv_1"
  },
  "goods_supply_refine": {
    "id": "goods_supply_refine",
    "groupId": "shelf_supply",
    "tabId": "shop_common",
    "itemId": "refineHammer",
    "itemCount": 1,
    "currencyItemId": "gold",
    "price": 2800,
    "sale": 88,
    "weight": 25,
    "dailyLimit": 3,
    "unlockCondition": "clear_chapter_2"
  },
  "goods_refine_pack": {
    "id": "goods_refine_pack",
    "groupId": "shelf_refine",
    "tabId": "shop_progression",
    "itemId": "refineHammer",
    "itemCount": 3,
    "currencyItemId": "diamond",
    "price": 105,
    "sale": 88,
    "weight": 45,
    "dailyLimit": 2,
    "unlockCondition": "clear_chapter_1"
  },
  "goods_refine_star": {
    "id": "goods_refine_star",
    "groupId": "shelf_refine",
    "tabId": "shop_progression",
    "itemId": "starStone",
    "itemCount": 20,
    "currencyItemId": "gold",
    "price": 14000,
    "sale": 78,
    "weight": 30,
    "dailyLimit": 4,
    "unlockCondition": "clear_chapter_1"
  },
  "goods_refine_weapon_ticket": {
    "id": "goods_refine_weapon_ticket",
    "groupId": "shelf_refine",
    "tabId": "shop_progression",
    "itemId": "weaponTicket",
    "itemCount": 2,
    "currencyItemId": "diamond",
    "price": 260,
    "sale": 87,
    "weight": 25,
    "dailyLimit": 2,
    "unlockCondition": "clear_chapter_2"
  },
  "goods_shrine_crystal": {
    "id": "goods_shrine_crystal",
    "groupId": "shelf_shrine",
    "tabId": "shop_progression",
    "itemId": "shrineCrystal",
    "itemCount": 3,
    "currencyItemId": "gold",
    "price": 6600,
    "sale": 82,
    "weight": 55,
    "dailyLimit": 4,
    "unlockCondition": "shrine_lv_1"
  },
  "goods_shrine_bond": {
    "id": "goods_shrine_bond",
    "groupId": "shelf_shrine",
    "tabId": "shop_progression",
    "itemId": "bondSeal",
    "itemCount": 1,
    "currencyItemId": "diamond",
    "price": 90,
    "sale": 90,
    "weight": 20,
    "dailyLimit": 2,
    "unlockCondition": "clear_chapter_2"
  },
  "goods_shrine_stamina": {
    "id": "goods_shrine_stamina",
    "groupId": "shelf_shrine",
    "tabId": "shop_progression",
    "itemId": "staminaPotion",
    "itemCount": 3,
    "currencyItemId": "diamond",
    "price": 60,
    "sale": 80,
    "weight": 25,
    "dailyLimit": 2,
    "unlockCondition": "default"
  },
  "goods_bond_mark": {
    "id": "goods_bond_mark",
    "groupId": "shelf_bond",
    "tabId": "shop_progression",
    "itemId": "bondSeal",
    "itemCount": 2,
    "currencyItemId": "diamond",
    "price": 160,
    "sale": 80,
    "weight": 40,
    "dailyLimit": 2,
    "unlockCondition": "clear_chapter_2"
  },
  "goods_bond_tent": {
    "id": "goods_bond_tent",
    "groupId": "shelf_bond",
    "tabId": "shop_progression",
    "itemId": "tentManual",
    "itemCount": 5,
    "currencyItemId": "gold",
    "price": 7200,
    "sale": 72,
    "weight": 35,
    "dailyLimit": 3,
    "unlockCondition": "default"
  },
  "goods_bond_hero_ticket": {
    "id": "goods_bond_hero_ticket",
    "groupId": "shelf_bond",
    "tabId": "shop_progression",
    "itemId": "heroTicket",
    "itemCount": 2,
    "currencyItemId": "diamond",
    "price": 320,
    "sale": 80,
    "weight": 25,
    "dailyLimit": 2,
    "unlockCondition": "clear_chapter_3"
  }
};
