/**
 * EquipmentSystem — 装备管理系统
 *
 * 职责：
 * - 管理背包中的装备列表
 * - 管理 5 个装备栏的穿戴状态
 * - 随机生成装备（通关掉落）
 * - 计算装备属性总和（输出到 StatSources.equipment）
 * - 穿脱逻辑
 */

import { EQUIP_SLOT_DATA, type EquipSlotRow } from '../../data/tables/equip-slot-data';
import { EQUIP_QUALITY_DATA, type EquipQualityRow } from '../../data/tables/equip-quality-data';
import { EQUIP_SUBSTAT_DATA, type EquipSubStatRow } from '../../data/tables/equip-substat-data';
import type { GemSocket } from '../gem/GemSystem';
import type { BaseStats } from '../../types';
import { EventBus, GameEvents } from '../../core/event-bus';

// ── 主属性基础值（按栏位） ──
const MAIN_STAT_BASE: Record<string, number> = {
  slot_helmet:    50,   // HP
  slot_chest:     30,   // defense
  slot_pants:     50,   // HP
  slot_boots:     10,   // moveSpeed
  slot_accessory: 20,   // attack
};

/** 装备实例（运行时对象） */
export interface EquipmentItem {
  /** 唯一实例 ID */
  uid: number;
  /** 栏位 ID */
  slotId: string;
  /** 品质 ID */
  qualityId: string;
  /** 品质名 */
  qualityName: string;
  /** 品质颜色 */
  qualityColor: string;
  /** 主属性类型 */
  mainStatType: string;
  /** 主属性值 */
  mainStatValue: number;
  /** 副属性列表 */
  subStats: { statKey: string; name: string; value: number; isPercent: boolean }[];
  /** 宝石孔列表（0-3 个） */
  gemSockets: GemSocket[];
}

export interface EquipmentSystemSnapshot {
  inventory: EquipmentItem[];
  equipped: Record<string, EquipmentItem | null>;
  nextUid: number;
}

let nextEquipUid = 1;

// 宝石孔数量概率（按 equipment-system.yaml）
const SOCKET_COUNT_WEIGHTS: { count: number; weight: number }[] = [
  { count: 0, weight: 30 },
  { count: 1, weight: 35 },
  { count: 2, weight: 25 },
  { count: 3, weight: 10 },
];

// 宝石孔形状概率
const SOCKET_SHAPE_WEIGHTS: { shape: string; weight: number }[] = [
  { shape: 'triangle', weight: 25 },
  { shape: 'diamond', weight: 25 },
  { shape: 'pentagon', weight: 20 },
  { shape: 'hexagon', weight: 20 },
  { shape: 'circle', weight: 10 },
];

export class EquipmentSystem {
  private slotConfigs: Record<string, EquipSlotRow>;
  private qualityConfigs: EquipQualityRow[];
  private subStatPool: EquipSubStatRow[];

  /** 背包（未穿戴的装备） */
  private inventory: EquipmentItem[] = [];

  /** 已穿戴装备（key = slotId） */
  private equipped: Record<string, EquipmentItem | null> = {};

  /** 背包容量 */
  private readonly MAX_INVENTORY = 50;
  private onChange: (() => void) | null = null;

  constructor() {
    this.slotConfigs = EQUIP_SLOT_DATA;
    this.qualityConfigs = Object.values(EQUIP_QUALITY_DATA);
    this.subStatPool = Object.values(EQUIP_SUBSTAT_DATA);

    // 初始化 5 个空栏位
    for (const slot of Object.values(this.slotConfigs)) {
      this.equipped[slot.id] = null;
    }
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  // ── 配置查询 ─────────────────────────────────────

  getSlots(): EquipSlotRow[] {
    return Object.values(this.slotConfigs);
  }

  getInventory(): EquipmentItem[] {
    return this.inventory;
  }

  getEquipped(slotId: string): EquipmentItem | null {
    return this.equipped[slotId] || null;
  }

  getAllEquipped(): Record<string, EquipmentItem | null> {
    return { ...this.equipped };
  }

  // ── 装备生成（掉落） ─────────────────────────────

  /**
   * 随机生成一件装备
   * @param slotId 指定栏位（可选，不指定则随机）
   * @param qualityId 指定品质（可选，不指定则按权重随机）
   */
  generateEquipment(slotId?: string, qualityId?: string): EquipmentItem {
    // 随机栏位
    const slots = Object.values(this.slotConfigs);
    const slot = slotId
      ? this.slotConfigs[slotId]
      : slots[Math.floor(Math.random() * slots.length)];

    // 随机品质（按权重）
    let quality: EquipQualityRow;
    if (qualityId) {
      quality = this.qualityConfigs.find(q => q.id === qualityId) || this.qualityConfigs[0];
    } else {
      quality = this.rollQuality();
    }

    // 主属性值
    const baseValue = MAIN_STAT_BASE[slot.id] || 50;
    const mainStatValue = Math.round(baseValue * quality.mainStatMultiplier);

    // 副属性
    const subStats = this.rollSubStats(quality.subStatCount);

    // 宝石孔
    const gemSockets = this.rollGemSockets();

    const item: EquipmentItem = {
      uid: nextEquipUid++,
      slotId: slot.id,
      qualityId: quality.id,
      qualityName: quality.name,
      qualityColor: quality.color,
      mainStatType: slot.mainStatType,
      mainStatValue,
      subStats,
      gemSockets,
    };

    return item;
  }

  /** 按权重随机品质 */
  private rollQuality(): EquipQualityRow {
    const totalWeight = this.qualityConfigs.reduce((sum, q) => sum + q.dropWeight, 0);
    let roll = Math.random() * totalWeight;
    for (const q of this.qualityConfigs) {
      roll -= q.dropWeight;
      if (roll <= 0) return q;
    }
    return this.qualityConfigs[0];
  }

  /** 随机副属性 */
  private rollSubStats(count: number): EquipmentItem['subStats'] {
    if (count <= 0 || this.subStatPool.length === 0) return [];

    const available = [...this.subStatPool];
    const result: EquipmentItem['subStats'] = [];

    for (let i = 0; i < count && available.length > 0; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const sub = available.splice(idx, 1)[0];
      const value = sub.minValue + Math.random() * (sub.maxValue - sub.minValue);

      result.push({
        statKey: sub.statKey,
        name: sub.name,
        value: Math.round(value * 1000) / 1000, // 保留3位小数
        isPercent: sub.isPercent,
      });
    }

    return result;
  }

  /** 随机宝石孔数量和形状 */
  private rollGemSockets(): GemSocket[] {
    // 随机孔数
    const totalWeight = SOCKET_COUNT_WEIGHTS.reduce((s, w) => s + w.weight, 0);
    let roll = Math.random() * totalWeight;
    let socketCount = 0;
    for (const entry of SOCKET_COUNT_WEIGHTS) {
      roll -= entry.weight;
      if (roll <= 0) {
        socketCount = entry.count;
        break;
      }
    }

    if (socketCount === 0) return [];

    // 随机每个孔的形状
    const sockets: GemSocket[] = [];
    const shapeTotal = SOCKET_SHAPE_WEIGHTS.reduce((s, w) => s + w.weight, 0);

    for (let i = 0; i < socketCount; i++) {
      let shapeRoll = Math.random() * shapeTotal;
      let shape = 'triangle';
      for (const entry of SOCKET_SHAPE_WEIGHTS) {
        shapeRoll -= entry.weight;
        if (shapeRoll <= 0) {
          shape = entry.shape;
          break;
        }
      }
      sockets.push({ shape, gemUid: null });
    }

    return sockets;
  }

  // ── 背包操作 ─────────────────────────────────────

  /** 添加装备到背包 */
  addToInventory(item: EquipmentItem): boolean {
    if (this.inventory.length >= this.MAX_INVENTORY) return false;
    this.inventory.push(item);
    this.notifyChanged();
    return true;
  }

  /** 从背包移除 */
  removeFromInventory(uid: number): EquipmentItem | null {
    const idx = this.inventory.findIndex(i => i.uid === uid);
    if (idx === -1) return null;
    const item = this.inventory.splice(idx, 1)[0];
    this.notifyChanged();
    return item;
  }

  // ── 穿脱逻辑 ─────────────────────────────────────

  /**
   * 穿戴装备
   * @returns 被替换下来的旧装备（如有）
   */
  equip(item: EquipmentItem): EquipmentItem | null {
    const slotId = item.slotId;

    // 从背包移除
    this.removeFromInventory(item.uid);

    // 如果栏位已有装备，卸下到背包
    const oldItem = this.equipped[slotId];
    if (oldItem) {
      this.addToInventory(oldItem);
    }

    // 穿戴
    this.equipped[slotId] = item;

    EventBus.emit(GameEvents.EQUIPMENT_CHANGED, { slotId, item });
    this.notifyChanged();

    return oldItem;
  }

  /** 卸下装备到背包 */
  unequip(slotId: string): EquipmentItem | null {
    const item = this.equipped[slotId];
    if (!item) return null;

    this.equipped[slotId] = null;
    this.addToInventory(item);

    EventBus.emit(GameEvents.EQUIPMENT_CHANGED, { slotId, item: null });
    this.notifyChanged();

    return item;
  }

  exportState(): EquipmentSystemSnapshot {
    return {
      inventory: this.inventory.map((item) => this.cloneItem(item)),
      equipped: Object.fromEntries(
        Object.entries(this.equipped).map(([slotId, item]) => [slotId, item ? this.cloneItem(item) : null]),
      ),
      nextUid: nextEquipUid,
    };
  }

  importState(snapshot: EquipmentSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.inventory = (snapshot.inventory || []).map((item) => this.cloneItem(item));

    for (const slotId of Object.keys(this.equipped)) {
      this.equipped[slotId] = null;
    }

    for (const [slotId, item] of Object.entries(snapshot.equipped || {})) {
      if (!(slotId in this.equipped)) continue;
      this.equipped[slotId] = item ? this.cloneItem(item) : null;
    }

    nextEquipUid = Math.max(1, Math.floor(snapshot.nextUid || 1));
  }

  // ── 属性计算 ─────────────────────────────────────

  /**
   * 计算所有已穿戴装备的属性总和
   * 返回 Partial<BaseStats>，供 HeroSystem.updateStatSource('equipment', ...) 使用
   */
  calculateEquipmentStats(): Partial<BaseStats> {
    const result: Record<string, number> = {};

    for (const item of Object.values(this.equipped)) {
      if (!item) continue;

      // 主属性（固定值加算）
      const key = item.mainStatType;
      if (key === 'hp') {
        result.maxHp = (result.maxHp || 0) + item.mainStatValue;
        result.hp = (result.hp || 0) + item.mainStatValue;
      } else {
        result[key] = (result[key] || 0) + item.mainStatValue;
      }

      // 副属性（百分比加算 — Phase 1 简化为固定值加算）
      // 完整实现应在 computeFinalStats 中区分百分比和固定值
      // MVP: 百分比×基础值转固定值
      for (const sub of item.subStats) {
        if (sub.isPercent) {
          // 百分比暂存原始值，由上层乘以基础属性
          const pctKey = sub.statKey;
          if (pctKey === 'hp') {
            result.maxHp = (result.maxHp || 0) + Math.round(sub.value * 1000);
            result.hp = (result.hp || 0) + Math.round(sub.value * 1000);
          } else if (pctKey === 'attack' || pctKey === 'defense' || pctKey === 'moveSpeed') {
            result[pctKey] = (result[pctKey] || 0) + Math.round(sub.value * 100);
          }
          // damageReduction / cdReduction 暂不处理（Phase 2+）
        }
      }
    }

    return result as Partial<BaseStats>;
  }

  private cloneItem(item: EquipmentItem): EquipmentItem {
    return {
      ...item,
      subStats: item.subStats.map((sub) => ({ ...sub })),
      gemSockets: item.gemSockets.map((socket) => ({ ...socket })),
    };
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
