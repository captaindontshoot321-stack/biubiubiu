/**
 * GachaSystem — 正式转盘抽卡系统
 *
 * 借鉴旧项目的设计：
 * - 池配置与奖励池分离
 * - 轮盘显示固定奖励格
 * - 结果通过权重从正式配表中抽取
 * - 支持保底与最近一次命中格索引
 */

import { GACHA_POOL_DATA, type GachaPoolRow } from '../../data/tables/gacha-pool-data';
import { GACHA_REWARD_POOL_DATA, type GachaRewardPoolRow } from '../../data/tables/gacha-reward-pool-data';
import type { ItemSystem } from '../item/ItemSystem';

export interface GachaResult {
  poolId: string;
  entryId: string;
  quality: string;
  itemType: string;
  itemId: string;
  amount: number;
  label: string;
  icon: string;
  isPity: boolean;
}

export interface GachaWheelSlot {
  id: string;
  label: string;
  icon: string;
  quality: string;
  rewardType: string;
  rewardId: string;
  rewardAmount: number;
  weight: number;
}

export interface GachaSystemSnapshot {
  pityCounters: Record<string, number>;
  wheelSlots: Record<string, GachaWheelSlot[]>;
  lastHitIndex: Record<string, number>;
}

const QUALITY_ORDER: Record<string, number> = {
  R: 1,
  SR: 2,
  SSR: 3,
  UR: 4,
};

export class GachaSystem {
  private readonly poolConfigs = new Map<string, GachaPoolRow>();
  private readonly rewardEntries = new Map<string, GachaRewardPoolRow[]>();
  private readonly pityCounters = new Map<string, number>();
  private readonly wheelSlots = new Map<string, GachaWheelSlot[]>();
  private readonly lastHitIndex = new Map<string, number>();
  private itemSystem: ItemSystem | null = null;
  private onChange: (() => void) | null = null;

  constructor() {
    for (const [id, row] of Object.entries(GACHA_POOL_DATA)) {
      this.poolConfigs.set(id, row);
      this.pityCounters.set(id, 0);
    }

    for (const row of Object.values(GACHA_REWARD_POOL_DATA)) {
      const list = this.rewardEntries.get(row.poolId) || [];
      list.push(row);
      this.rewardEntries.set(row.poolId, list);
    }
  }

  bindItemSystem(itemSystem: ItemSystem): void {
    this.itemSystem = itemSystem;
    this.itemSystem.ensureInitialized();
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  getAllPools(): GachaPoolRow[] {
    return Array.from(this.poolConfigs.values());
  }

  getPoolConfig(poolId: string): GachaPoolRow | undefined {
    return this.poolConfigs.get(poolId);
  }

  getPityCount(poolId: string): number {
    return this.pityCounters.get(poolId) || 0;
  }

  getLastHitIndex(poolId: string): number {
    return this.lastHitIndex.get(poolId) ?? 0;
  }

  getCurrencySummary(): string {
    return this.itemSystem?.getSummaryText() || '';
  }

  getWheelSlots(poolId: string): GachaWheelSlot[] {
    if (!this.wheelSlots.has(poolId)) {
      this.refreshWheelSlots(poolId);
    }
    return this.wheelSlots.get(poolId) || [];
  }

  refreshWheelSlots(poolId: string): void {
    const config = this.poolConfigs.get(poolId);
    const entries = [...(this.rewardEntries.get(poolId) || [])];
    if (!config || entries.length === 0) {
      this.wheelSlots.set(poolId, []);
      return;
    }

    const segmentCount = Math.max(4, config.segmentCount || entries.length);
    const sorted = entries.sort((a, b) => b.weight - a.weight);
    const wheel: GachaWheelSlot[] = [];
    for (let i = 0; i < Math.min(segmentCount, sorted.length); i++) {
      const row = sorted[i];
      wheel.push({
        id: row.id,
        label: row.label,
        icon: row.icon,
        quality: row.quality,
        rewardType: row.rewardType,
        rewardId: row.rewardId,
        rewardAmount: row.rewardAmount,
        weight: row.weight,
      });
    }
    this.wheelSlots.set(poolId, wheel);
    this.notifyChanged();
  }

  pullSingle(poolId: string): GachaResult | null {
    const config = this.poolConfigs.get(poolId);
    if (!config || !this.tryConsumeCost(config.singleCostType, config.singleCostAmount)) {
      return null;
    }

    return this.executePull(poolId, config, false);
  }

  pullTen(poolId: string): GachaResult[] | null {
    const config = this.poolConfigs.get(poolId);
    if (!config || !this.tryConsumeCost(config.tenCostType, config.tenCostAmount)) {
      return null;
    }

    const results: GachaResult[] = [];
    let hasGuarantee = false;

    for (let i = 0; i < 10; i++) {
      const result = this.executePull(poolId, config, false);
      results.push(result);
      if (QUALITY_ORDER[result.quality] >= QUALITY_ORDER.SR) {
        hasGuarantee = true;
      }
    }

    if (!hasGuarantee) {
      results[9] = this.executePull(poolId, config, true, 'SR');
    }

    const highlight = [...results].sort((a, b) => QUALITY_ORDER[b.quality] - QUALITY_ORDER[a.quality])[0];
    const wheel = this.getWheelSlots(poolId);
    const hitIndex = Math.max(0, wheel.findIndex(slot => slot.id === highlight.entryId));
    this.lastHitIndex.set(poolId, hitIndex);
    this.notifyChanged();

    return results;
  }

  exportState(): GachaSystemSnapshot {
    return {
      pityCounters: Object.fromEntries(this.pityCounters.entries()),
      wheelSlots: Object.fromEntries(
        Array.from(this.wheelSlots.entries()).map(([poolId, slots]) => [poolId, slots.map((slot) => ({ ...slot }))]),
      ),
      lastHitIndex: Object.fromEntries(this.lastHitIndex.entries()),
    };
  }

  importState(snapshot: GachaSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    for (const poolId of this.poolConfigs.keys()) {
      this.pityCounters.set(poolId, 0);
    }
    this.wheelSlots.clear();
    this.lastHitIndex.clear();

    for (const [poolId, count] of Object.entries(snapshot.pityCounters || {})) {
      if (!this.poolConfigs.has(poolId)) continue;
      this.pityCounters.set(poolId, Math.max(0, Math.floor(count)));
    }

    for (const [poolId, slots] of Object.entries(snapshot.wheelSlots || {})) {
      if (!this.poolConfigs.has(poolId)) continue;
      this.wheelSlots.set(poolId, (slots || []).map((slot) => ({ ...slot })));
    }

    for (const [poolId, index] of Object.entries(snapshot.lastHitIndex || {})) {
      if (!this.poolConfigs.has(poolId)) continue;
      this.lastHitIndex.set(poolId, Math.max(0, Math.floor(index)));
    }
  }

  private executePull(poolId: string, config: GachaPoolRow, forced: boolean, minimumQuality?: string): GachaResult {
    const pity = (this.pityCounters.get(poolId) || 0) + 1;
    this.pityCounters.set(poolId, pity);

    const pityQuality = this.resolvePityQuality(config);
    const shouldPity = !forced && config.pityCount > 0 && pity >= config.pityCount;
    const rolledQuality = this.rollQuality(config);
    const wantedQuality = shouldPity ? pityQuality : (minimumQuality || rolledQuality);

    const entry = this.pickEntry(poolId, wantedQuality, shouldPity || !!minimumQuality);
    if (shouldPity) {
      this.pityCounters.set(poolId, 0);
    } else if (QUALITY_ORDER[entry.quality] >= QUALITY_ORDER.SSR) {
      this.pityCounters.set(poolId, 0);
    }

    if (entry.rewardType === 'resource') {
      this.itemSystem?.addItem(entry.rewardId, entry.rewardAmount);
    }

    const wheel = this.getWheelSlots(poolId);
    const hitIndex = Math.max(0, wheel.findIndex(slot => slot.id === entry.id));
    this.lastHitIndex.set(poolId, hitIndex);
    this.notifyChanged();

    return {
      poolId,
      entryId: entry.id,
      quality: entry.quality,
      itemType: entry.rewardType,
      itemId: entry.rewardId,
      amount: entry.rewardAmount,
      label: entry.label,
      icon: entry.icon,
      isPity: shouldPity || !!forced,
    };
  }

  private pickEntry(poolId: string, quality?: string, allowHigher: boolean = false): GachaRewardPoolRow {
    const all = [...(this.rewardEntries.get(poolId) || [])];
    const candidates = quality
      ? all.filter(entry => allowHigher
        ? QUALITY_ORDER[entry.quality] >= QUALITY_ORDER[quality]
        : entry.quality === quality)
      : all;

    const source = candidates.length > 0 ? candidates : all;
    const total = source.reduce((sum, item) => sum + Math.max(1, item.weight), 0);
    let roll = Math.random() * total;

    for (const entry of source) {
      roll -= Math.max(1, entry.weight);
      if (roll <= 0) {
        return entry;
      }
    }

    return source[source.length - 1];
  }

  private resolvePityQuality(config: GachaPoolRow): string {
    if ((config.pityResult || '').includes('UR')) return 'UR';
    if ((config.pityResult || '').includes('SSR')) return 'SSR';
    return 'SR';
  }

  private rollQuality(config: GachaPoolRow): string {
    const roll = Math.random();
    const ur = Math.max(0, config.rateUR || 0);
    const ssr = Math.max(0, config.rateSSR || 0);
    const sr = Math.max(0, config.rateSR || 0);

    if (roll < ur) return 'UR';
    if (roll < ur + ssr) return 'SSR';
    if (roll < ur + ssr + sr) return 'SR';
    return 'R';
  }

  private tryConsumeCost(costType: string, amount: number): boolean {
    if (!this.itemSystem) return false;
    return this.itemSystem.consumeItem(costType, amount);
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
