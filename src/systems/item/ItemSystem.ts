/**
 * ItemSystem — 通用道具/货币系统（参考旧项目抽卡库存结构做精简迁移）
 *
 * 目标：
 * - 管理钻石 / 金币 / 抽卡券等通用资源
 * - 为 Gacha / Bag / 后续商店提供统一的库存读写入口
 */

import { ITEM_DATA, type ItemRow } from '../../data/tables/item-data';
import { DROP_GROUP_DATA } from '../../data/tables/drop-group-data';
import { DROP_PACK_DATA, type DropPackRow } from '../../data/tables/drop-pack-data';

export interface ItemGrantInput {
  itemId: string;
  amount: number;
}

export interface ItemGrantResult {
  itemId: string;
  name: string;
  icon: string;
  amount: number;
  quality: string;
}

export interface ItemSystemSnapshot {
  inventory: Record<string, number>;
}

export class ItemSystem {
  private readonly itemConfigs: Record<string, ItemRow> = ITEM_DATA;
  private readonly inventory = new Map<string, number>();
  private initialized = false;
  private onChange: (() => void) | null = null;

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  ensureInitialized(): void {
    if (this.initialized) return;

    const defaults: Record<string, number> = {
      diamond: 2500,
      gold: 120000,
      heroTicket: 5,
      weaponTicket: 5,
      mercTicket: 10,
      expBook: 20,
      starStone: 80,
    };

    for (const [id, amount] of Object.entries(defaults)) {
      this.inventory.set(id, amount);
    }

    this.initialized = true;
  }

  getConfig(itemId: string): ItemRow | undefined {
    return this.itemConfigs[itemId];
  }

  getAllConfigs(): ItemRow[] {
    return Object.values(this.itemConfigs).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getItemsByCategory(category: string): ItemRow[] {
    return this.getAllConfigs().filter((item) => item.category === category);
  }

  getCount(itemId: string): number {
    this.ensureInitialized();
    return this.inventory.get(itemId) || 0;
  }

  setCount(itemId: string, amount: number): void {
    this.ensureInitialized();
    this.inventory.set(itemId, Math.max(0, Math.floor(amount)));
    this.notifyChanged();
  }

  addItem(itemId: string, amount: number): ItemGrantResult | null {
    this.ensureInitialized();
    const config = this.getConfig(itemId);
    if (!config) return null;

    const next = this.getCount(itemId) + Math.max(0, Math.floor(amount));
    this.inventory.set(itemId, next);
    this.notifyChanged();

    return {
      itemId,
      name: config.name,
      icon: config.icon,
      amount: Math.max(0, Math.floor(amount)),
      quality: config.quality,
    };
  }

  grantItems(entries: ItemGrantInput[]): ItemGrantResult[] {
    const results: ItemGrantResult[] = [];
    for (const entry of entries) {
      const granted = this.addItem(entry.itemId, entry.amount);
      if (granted) {
        results.push(granted);
      }
    }
    return results;
  }

  canAfford(itemId: string, amount: number): boolean {
    return this.getCount(itemId) >= Math.max(0, Math.floor(amount));
  }

  consumeItem(itemId: string, amount: number): boolean {
    this.ensureInitialized();
    const cost = Math.max(0, Math.floor(amount));
    if (!this.canAfford(itemId, cost)) return false;

    this.inventory.set(itemId, this.getCount(itemId) - cost);
    this.notifyChanged();
    return true;
  }

  exportState(): ItemSystemSnapshot {
    this.ensureInitialized();
    return {
      inventory: Object.fromEntries(this.inventory.entries()),
    };
  }

  importState(snapshot: ItemSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.ensureInitialized();
    this.inventory.clear();

    for (const [itemId, amount] of Object.entries(snapshot.inventory || {})) {
      if (!this.itemConfigs[itemId]) continue;
      this.inventory.set(itemId, Math.max(0, Math.floor(amount)));
    }
  }

  getDisplayMeta(itemId: string): { name: string; icon: string; quality: string } {
    const config = this.getConfig(itemId);
    if (!config) {
      return { name: itemId, icon: '📦', quality: 'R' };
    }

    return {
      name: config.name,
      icon: config.icon,
      quality: config.quality,
    };
  }

  getSummaryText(): string {
    return [
      `💎 ${this.getCount('diamond')}`,
      `🪙 ${this.getCount('gold')}`,
      `🎫H ${this.getCount('heroTicket')}`,
      `🎫W ${this.getCount('weaponTicket')}`,
      `🎫M ${this.getCount('mercTicket')}`,
    ].join('   ');
  }

  rollDropPack(packId: string, times: number = 1): ItemGrantResult[] {
    const entries = Object.values(DROP_PACK_DATA).filter((row) => row.packId === packId);
    if (entries.length === 0) return [];

    const grants: ItemGrantInput[] = [];
    for (let index = 0; index < Math.max(1, times); index++) {
      grants.push(...this.rollDropEntries(entries));
    }

    return this.grantItems(grants);
  }

  private rollDropEntries(entries: DropPackRow[]): ItemGrantInput[] {
    const results: ItemGrantInput[] = [];
    const usedTargetIds = new Set<string>();
    const rollType = entries[0]?.rollType || 'multi';

    if (rollType === 'single') {
      const candidates = entries.filter((entry) => this.hitDropProbability(entry));
      const picked = this.pickWeighted(candidates, (entry) => entry.weight);
      if (!picked) return results;
      return this.resolveDropTarget(picked, usedTargetIds);
    }

    for (const entry of entries) {
      if (!this.hitDropProbability(entry)) continue;
      results.push(...this.resolveDropTarget(entry, usedTargetIds));
    }
    return results;
  }

  private resolveDropTarget(entry: DropPackRow, usedTargetIds: Set<string>): ItemGrantInput[] {
    if (entry.noRepeat && usedTargetIds.has(entry.targetId)) {
      return [];
    }

    usedTargetIds.add(entry.targetId);
    const times = this.randomInt(entry.minTimes, Math.max(entry.minTimes, entry.maxTimes));
    if (times <= 0) return [];

    if (entry.targetType === 'item') {
      return [{ itemId: entry.targetId, amount: times }];
    }

    if (entry.targetType === 'group') {
      return this.rollDropGroup(entry.targetId, times);
    }

    return [];
  }

  private rollDropGroup(groupId: string, times: number): ItemGrantInput[] {
    const source = Object.values(DROP_GROUP_DATA).filter((row) => row.groupId === groupId);
    const results: ItemGrantInput[] = [];

    for (let index = 0; index < Math.max(1, times); index++) {
      const picked = this.pickWeighted(source, (entry) => entry.weight);
      if (!picked) continue;
      results.push({
        itemId: picked.itemId,
        amount: this.randomInt(picked.minCount, Math.max(picked.minCount, picked.maxCount)),
      });
    }

    return results;
  }

  private hitDropProbability(entry: DropPackRow): boolean {
    const probability = Math.max(0, Math.min(1, entry.probability));
    return probability >= 1 || Math.random() <= probability;
  }

  private pickWeighted<T>(entries: T[], weightOf: (entry: T) => number): T | null {
    if (entries.length === 0) return null;
    const total = entries.reduce((sum, entry) => sum + Math.max(1, weightOf(entry)), 0);
    let roll = Math.random() * total;

    for (const entry of entries) {
      roll -= Math.max(1, weightOf(entry));
      if (roll <= 0) return entry;
    }

    return entries[entries.length - 1] || null;
  }

  private randomInt(min: number, max: number): number {
    const from = Math.floor(min || 0);
    const to = Math.floor(max || 0);
    if (to <= from) return from;
    return from + Math.floor(Math.random() * (to - from + 1));
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
