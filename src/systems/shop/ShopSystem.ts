import { SHOP_GOODS_DATA, type ShopGoodsRow } from '../../data/tables/shop-goods-data';
import { SHOP_TAB_DATA, type ShopTabRow } from '../../data/tables/shop-tab-data';
import type { ItemSystem } from '../item/ItemSystem';

export interface ShopDisplayedGood {
  id: string;
  groupId: string;
  tabId: string;
  itemId: string;
  itemCount: number;
  currencyItemId: string;
  price: number;
  sale: number;
  dailyLimit: number;
  unlockCondition: string;
}

export interface ShopSystemSnapshot {
  selections: Record<string, ShopDisplayedGood[]>;
  purchasedCounts: Record<string, number>;
}

function pickWeighted<T>(entries: T[], weightOf: (entry: T) => number): T | null {
  if (entries.length === 0) return null;
  const totalWeight = entries.reduce((sum, entry) => sum + Math.max(1, weightOf(entry)), 0);
  let roll = Math.random() * totalWeight;
  for (const entry of entries) {
    roll -= Math.max(1, weightOf(entry));
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1] || null;
}

export class ShopSystem {
  private readonly tabs = new Map<string, ShopTabRow>();
  private readonly goodsByGroup = new Map<string, ShopGoodsRow[]>();
  private readonly selections = new Map<string, ShopDisplayedGood[]>();
  private readonly purchasedCounts = new Map<string, number>();
  private itemSystem: ItemSystem | null = null;
  private onChange: (() => void) | null = null;

  constructor() {
    for (const [id, row] of Object.entries(SHOP_TAB_DATA)) {
      this.tabs.set(id, row);
    }

    for (const row of Object.values(SHOP_GOODS_DATA)) {
      const list = this.goodsByGroup.get(row.groupId) || [];
      list.push(row);
      this.goodsByGroup.set(row.groupId, list);
    }
  }

  bindItemSystem(itemSystem: ItemSystem): void {
    this.itemSystem = itemSystem;
    this.itemSystem.ensureInitialized();
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  getTabs(): ShopTabRow[] {
    return Array.from(this.tabs.values());
  }

  getTab(id: string): ShopTabRow | undefined {
    return this.tabs.get(id);
  }

  getDisplayedGoods(tabId: string): ShopDisplayedGood[] {
    if (!this.selections.has(tabId)) {
      this.refreshTab(tabId, false);
    }
    return this.selections.get(tabId) || [];
  }

  refreshTab(tabId: string, consumeCost: boolean = true): boolean {
    const tab = this.tabs.get(tabId);
    if (!tab) return false;

    if (consumeCost && tab.refreshType === 'manual' && tab.refreshCostItemId) {
      if (!this.itemSystem?.consumeItem(tab.refreshCostItemId, tab.refreshCostAmount)) {
        return false;
      }
    }

    const displayed: ShopDisplayedGood[] = [];
    for (const groupId of tab.shelfKeys ?? []) {
      const options = (this.goodsByGroup.get(groupId) || []).filter((row) => row.tabId === tabId);
      const picked = pickWeighted(options, (row) => row.weight);
      if (!picked) continue;
      displayed.push({
        id: picked.id,
        groupId: picked.groupId,
        tabId: picked.tabId,
        itemId: picked.itemId,
        itemCount: picked.itemCount,
        currencyItemId: picked.currencyItemId,
        price: picked.price,
        sale: picked.sale,
        dailyLimit: picked.dailyLimit,
        unlockCondition: picked.unlockCondition,
      });
    }

    this.selections.set(tabId, displayed);
    this.notifyChanged();
    return true;
  }

  getPurchasedCount(goodsId: string): number {
    return this.purchasedCounts.get(goodsId) || 0;
  }

  buy(goodsId: string): boolean {
    const goods = Object.values(SHOP_GOODS_DATA).find((row) => row.id === goodsId);
    if (!goods || !this.itemSystem) return false;
    const purchased = this.getPurchasedCount(goodsId);
    if (goods.dailyLimit > 0 && purchased >= goods.dailyLimit) return false;
    if (!this.itemSystem.consumeItem(goods.currencyItemId, goods.price)) return false;
    this.itemSystem.addItem(goods.itemId, goods.itemCount);
    this.purchasedCounts.set(goodsId, purchased + 1);
    this.notifyChanged();
    return true;
  }

  exportState(): ShopSystemSnapshot {
    return {
      selections: Object.fromEntries(this.selections.entries()),
      purchasedCounts: Object.fromEntries(this.purchasedCounts.entries()),
    };
  }

  importState(snapshot: ShopSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.selections.clear();
    this.purchasedCounts.clear();

    for (const [tabId, entries] of Object.entries(snapshot.selections || {})) {
      this.selections.set(tabId, (entries || []).map((entry) => ({
        id: entry.id,
        groupId: entry.groupId,
        tabId: entry.tabId,
        itemId: entry.itemId,
        itemCount: Math.max(0, Math.floor(entry.itemCount)),
        currencyItemId: entry.currencyItemId,
        price: Math.max(0, Math.floor(entry.price)),
        sale: Math.max(0, Math.floor(entry.sale)),
        dailyLimit: Math.max(0, Math.floor(entry.dailyLimit)),
        unlockCondition: entry.unlockCondition,
      })));
    }

    for (const [goodsId, count] of Object.entries(snapshot.purchasedCounts || {})) {
      this.purchasedCounts.set(goodsId, Math.max(0, Math.floor(count)));
    }
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}