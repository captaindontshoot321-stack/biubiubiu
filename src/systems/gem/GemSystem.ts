/**
 * GemSystem — 宝石系统
 *
 * 职责：
 * - 管理宝石背包（拥有的宝石列表）
 * - 宝石随机生成（品种 + 品质）
 * - 宝石镶嵌到装备孔位（形状匹配校验）
 * - 宝石拆卸
 * - 3 合 1 合成（同品种同品质 → 高一级品质）
 * - 计算所有已镶嵌宝石的属性总和
 * - Phase 3：异种宝石 + 套装词缀判定
 */

import { GEM_VARIETY_DATA, type GemVarietyRow } from '../../data/tables/gem-variety-data';
import { GEM_QUALITY_DATA, type GemQualityRow } from '../../data/tables/gem-quality-data';
import { GEM_SET_AFFIX_DATA, type GemSetAffixRow } from '../../data/tables/gem-set-affix-data';
import type { EquipmentItem, EquipmentSystem } from '../equipment/EquipmentSystem';

// ── 类型定义 ──────────────────────────────────────

/** 宝石实例（运行时） */
export interface GemInstance {
  /** 唯一运行时 ID */
  uid: number;
  /** 品种 ID */
  varietyId: string;
  /** 品质 ID */
  qualityId: string;
  /** 是否已镶嵌 */
  socketed: boolean;
  /** 是否异种 */
  isExotic: boolean;
  /** 套装词缀 ID（异种宝石专属） */
  setAffixId: string | null;
}

/** 宝石孔位（装备上的） */
export interface GemSocket {
  /** 孔位形状 */
  shape: string;
  /** 镶嵌的宝石 UID（null = 空孔） */
  gemUid: number | null;
}

/** 宝石属性计算结果 */
export interface GemStatResult {
  attack: number;
  defense: number;
  hp: number;
  moveSpeed: number;
  expGain: number;
  pickupRange: number;
  hpRegen: number;
  abnormalRate: number;
  floatRate: number;
  knockbackRate: number;
  knockdownRate: number;
}

export interface ActiveSetBonus {
  setAffixId: string;
  name: string;
  totalLevel: number;
  threshold: number;
  description: string;
}

export interface GemSystemSnapshot {
  inventory: GemInstance[];
  nextUid: number;
}

// ── 常量 ──────────────────────────────────────

const MAX_GEM_INVENTORY = 100;
const SYNTHESIS_COUNT = 3;

let nextGemUid = 1;

const QUALITY_UPGRADE_CHAIN: string[] = [
  'quality_rough',
  'quality_common',
  'quality_fine',
  'quality_excellent',
  'quality_perfect',
  'quality_legendary',
];

const EXOTIC_MUTATION_CHANCE: Record<string, number> = {
  quality_rough: 0.005,
  quality_common: 0.01,
  quality_fine: 0.02,
  quality_excellent: 0.03,
  quality_perfect: 0.05,
  quality_legendary: 0.08,
};

const SET_AFFIX_LEVEL_BY_QUALITY: Record<string, number> = {
  quality_rough: 1,
  quality_common: 2,
  quality_fine: 3,
  quality_excellent: 4,
  quality_perfect: 5,
  quality_legendary: 6,
};

function emptyGemStats(): GemStatResult {
  return {
    attack: 0,
    defense: 0,
    hp: 0,
    moveSpeed: 0,
    expGain: 0,
    pickupRange: 0,
    hpRegen: 0,
    abnormalRate: 0,
    floatRate: 0,
    knockbackRate: 0,
    knockdownRate: 0,
  };
}

function isShapeCompatible(socketShape: string, gemShape: string): boolean {
  if (gemShape === 'circle') return true;
  return socketShape === gemShape;
}

function getDroppableVarieties(): GemVarietyRow[] {
  return Object.values(GEM_VARIETY_DATA).filter(v => v.shape !== 'circle');
}

function getDroppableQualities(): { quality: GemQualityRow; weight: number }[] {
  return Object.values(GEM_QUALITY_DATA)
    .filter(q => q.dropWeight > 0)
    .map(q => ({ quality: q, weight: q.dropWeight }));
}

function getSetThreshold(totalLevel: number): number {
  if (totalLevel >= 12) return 12;
  if (totalLevel >= 8) return 8;
  if (totalLevel >= 5) return 5;
  if (totalLevel >= 2) return 2;
  return 0;
}

// ── 系统类 ──────────────────────────────────────

export class GemSystem {
  private inventory: Map<number, GemInstance> = new Map();
  private varieties: Map<string, GemVarietyRow> = new Map();
  private qualities: Map<string, GemQualityRow> = new Map();
  private setAffixes: Map<string, GemSetAffixRow> = new Map();
  private onChange: (() => void) | null = null;

  constructor() {
    for (const [id, row] of Object.entries(GEM_VARIETY_DATA)) {
      this.varieties.set(id, row);
    }
    for (const [id, row] of Object.entries(GEM_QUALITY_DATA)) {
      this.qualities.set(id, row);
    }
    for (const [id, row] of Object.entries(GEM_SET_AFFIX_DATA)) {
      this.setAffixes.set(id, row);
    }
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  ensureStarterGems(count: number = 8): void {
    if (this.inventory.size > 0) return;
    for (let i = 0; i < count; i++) {
      this.generateGem();
    }
  }

  getVariety(varietyId: string): GemVarietyRow | undefined {
    return this.varieties.get(varietyId);
  }

  getQuality(qualityId: string): GemQualityRow | undefined {
    return this.qualities.get(qualityId);
  }

  getGem(uid: number): GemInstance | undefined {
    return this.inventory.get(uid);
  }

  getGemItemId(varietyId: string): string {
    return varietyId.startsWith('gem_') ? `item_${varietyId}` : varietyId;
  }

  getGemIconResourceId(varietyId: string): string | undefined {
    return varietyId.startsWith('gem_') ? `icon_${varietyId}` : undefined;
  }

  getAllGems(): GemInstance[] {
    return Array.from(this.inventory.values());
  }

  getUnSocketedGems(): GemInstance[] {
    return this.getAllGems().filter(g => !g.socketed);
  }

  generateGem(): GemInstance | null {
    if (this.inventory.size >= MAX_GEM_INVENTORY) return null;

    const droppable = getDroppableVarieties();
    const variety = droppable[Math.floor(Math.random() * droppable.length)];

    const qualityPool = getDroppableQualities();
    const totalWeight = qualityPool.reduce((sum, q) => sum + q.weight, 0);
    let roll = Math.random() * totalWeight;
    let selectedQuality = qualityPool[0].quality;
    for (const entry of qualityPool) {
      roll -= entry.weight;
      if (roll <= 0) {
        selectedQuality = entry.quality;
        break;
      }
    }

    const gem: GemInstance = {
      uid: nextGemUid++,
      varietyId: variety.id,
      qualityId: selectedQuality.id,
      socketed: false,
      isExotic: false,
      setAffixId: null,
    };

    this.tryMutateExotic(gem);
    this.inventory.set(gem.uid, gem);
    this.notifyChanged();
    return gem;
  }

  private tryMutateExotic(gem: GemInstance): void {
    const chance = EXOTIC_MUTATION_CHANCE[gem.qualityId] || 0;
    if (chance <= 0 || Math.random() >= chance || this.setAffixes.size === 0) return;

    const pool = Array.from(this.setAffixes.values());
    const selected = pool[Math.floor(Math.random() * pool.length)];
    gem.isExotic = true;
    gem.setAffixId = selected.id;
  }

  socketGem(gemUid: number, socket: GemSocket): boolean {
    const gem = this.inventory.get(gemUid);
    if (!gem || gem.socketed) return false;
    if (socket.gemUid !== null) return false;

    const variety = this.varieties.get(gem.varietyId);
    if (!variety) return false;
    if (!isShapeCompatible(socket.shape, variety.shape)) return false;

    socket.gemUid = gemUid;
    gem.socketed = true;
    this.notifyChanged();
    return true;
  }

  unsocketGem(socket: GemSocket): boolean {
    if (socket.gemUid === null) return false;

    const gem = this.inventory.get(socket.gemUid);
    if (gem) {
      gem.socketed = false;
    }

    socket.gemUid = null;
    this.notifyChanged();
    return true;
  }

  synthesize(gemUids: [number, number, number]): GemInstance | null {
    if (gemUids.length !== SYNTHESIS_COUNT) return null;

    const gems = gemUids.map(uid => this.inventory.get(uid)).filter(Boolean) as GemInstance[];
    if (gems.length !== SYNTHESIS_COUNT) return null;
    if (gems.some(g => g.socketed)) return null;

    const varietyId = gems[0].varietyId;
    const qualityId = gems[0].qualityId;
    if (!gems.every(g => g.varietyId === varietyId && g.qualityId === qualityId)) return null;

    const qualityIndex = QUALITY_UPGRADE_CHAIN.indexOf(qualityId);
    if (qualityIndex < 0 || qualityIndex >= QUALITY_UPGRADE_CHAIN.length - 1) return null;

    const nextQualityId = QUALITY_UPGRADE_CHAIN[qualityIndex + 1];

    for (const gem of gems) {
      this.inventory.delete(gem.uid);
    }

    const newGem: GemInstance = {
      uid: nextGemUid++,
      varietyId,
      qualityId: nextQualityId,
      socketed: false,
      isExotic: false,
      setAffixId: null,
    };

    this.tryMutateExotic(newGem);
    this.inventory.set(newGem.uid, newGem);
    this.notifyChanged();
    return newGem;
  }

  exportState(): GemSystemSnapshot {
    return {
      inventory: this.getAllGems().map((gem) => ({ ...gem })),
      nextUid: nextGemUid,
    };
  }

  importState(snapshot: GemSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.inventory.clear();
    for (const gem of snapshot.inventory || []) {
      this.inventory.set(gem.uid, { ...gem });
    }
    nextGemUid = Math.max(1, Math.floor(snapshot.nextUid || 1));
  }

  calculateGemStats(gemUids: number[]): GemStatResult {
    const result = emptyGemStats();

    for (const uid of gemUids) {
      const gem = this.inventory.get(uid);
      if (!gem || gem.isExotic) continue;

      const variety = this.varieties.get(gem.varietyId);
      const quality = this.qualities.get(gem.qualityId);
      if (!variety || !quality) continue;

      const value = variety.baseValue * quality.multiplier;
      switch (variety.statType) {
        case 'attack': result.attack += value; break;
        case 'defense': result.defense += value; break;
        case 'hp': result.hp += value; break;
        case 'moveSpeed': result.moveSpeed += value; break;
        case 'expGain': result.expGain += value; break;
        case 'pickupRange': result.pickupRange += value; break;
        case 'hpRegen': result.hpRegen += value; break;
        case 'abnormalRate': result.abnormalRate += value; break;
        case 'floatRate': result.floatRate += value; break;
        case 'knockbackRate': result.knockbackRate += value; break;
        case 'knockdownRate': result.knockdownRate += value; break;
      }
    }

    return result;
  }

  calculateEquippedGemStats(equipmentSystem: EquipmentSystem): GemStatResult {
    return this.calculateGemStats(this.getSocketedGemUidsFromEquipment(equipmentSystem));
  }

  getSocketedGemUidsFromEquipment(equipmentSystem: EquipmentSystem): number[] {
    const result: number[] = [];
    for (const item of Object.values(equipmentSystem.getAllEquipped())) {
      if (!item) continue;
      for (const socket of item.gemSockets) {
        if (socket.gemUid !== null) {
          result.push(socket.gemUid);
        }
      }
    }
    return result;
  }

  tryAutoSocketIntoEquipped(equipmentSystem: EquipmentSystem, maxCount: number = 99): { socketed: number; names: string[] } {
    const equippedItems = Object.values(equipmentSystem.getAllEquipped()).filter(Boolean) as EquipmentItem[];
    const gems = this.getUnSocketedGems().sort((a, b) => this.getGemScore(b) - this.getGemScore(a));
    const names: string[] = [];
    let socketed = 0;

    for (const gem of gems) {
      if (socketed >= maxCount) break;
      const variety = this.varieties.get(gem.varietyId);
      if (!variety) continue;

      for (const item of equippedItems) {
        if (gem.isExotic && this.hasExoticGem(item)) continue;

        const targetSocket = item.gemSockets.find(socket => {
          return socket.gemUid === null && isShapeCompatible(socket.shape, variety.shape);
        });

        if (targetSocket && this.socketGem(gem.uid, targetSocket)) {
          socketed++;
          names.push(this.getGemDisplayName(gem));
          break;
        }
      }
    }

    return { socketed, names };
  }

  getSetAffixTotals(equipmentSystem: EquipmentSystem): Record<string, number> {
    const totals: Record<string, number> = {};

    for (const item of Object.values(equipmentSystem.getAllEquipped())) {
      if (!item) continue;
      const contribution = this.getItemSetContribution(item);
      if (!contribution) continue;
      totals[contribution.setAffixId] = (totals[contribution.setAffixId] || 0) + contribution.level;
    }

    return totals;
  }

  getActiveSetBonus(equipmentSystem: EquipmentSystem): ActiveSetBonus | null {
    const totals = this.getSetAffixTotals(equipmentSystem);
    let bestId = '';
    let bestLevel = 0;

    for (const [setAffixId, totalLevel] of Object.entries(totals)) {
      if (totalLevel > bestLevel) {
        bestId = setAffixId;
        bestLevel = totalLevel;
      }
    }

    const threshold = getSetThreshold(bestLevel);
    if (!bestId || threshold < 2) return null;

    return {
      setAffixId: bestId,
      name: this.getSetAffixName(bestId),
      totalLevel: bestLevel,
      threshold,
      description: this.getSetEffectDescription(bestId, bestLevel),
    };
  }

  getSetAffixName(setAffixId: string): string {
    return this.setAffixes.get(setAffixId)?.name || setAffixId;
  }

  getSetEffectDescription(setAffixId: string, totalLevel: number): string {
    const row = this.setAffixes.get(setAffixId);
    if (!row) return '';

    const threshold = getSetThreshold(totalLevel);
    if (threshold >= 12) return row.effectLv12;
    if (threshold >= 8) return row.effectLv8;
    if (threshold >= 5) return row.effectLv5;
    if (threshold >= 2) return row.effectLv2;
    return '未激活';
  }

  getGemDisplayName(gem: GemInstance): string {
    const variety = this.varieties.get(gem.varietyId);
    const quality = this.qualities.get(gem.qualityId);
    const baseName = `${quality?.name || ''}${variety?.name || ''}`;
    if (!gem.isExotic || !gem.setAffixId) {
      return baseName;
    }
    return `异种${baseName}[${this.getSetAffixName(gem.setAffixId)}]`;
  }

  getGemStatDesc(gem: GemInstance): string {
    const quality = this.qualities.get(gem.qualityId);
    if (gem.isExotic && gem.setAffixId) {
      return `${this.getSetAffixName(gem.setAffixId)} Lv${SET_AFFIX_LEVEL_BY_QUALITY[gem.qualityId] || 1}`;
    }

    const variety = this.varieties.get(gem.varietyId);
    if (!variety || !quality) return '';

    const value = variety.baseValue * quality.multiplier;
    if (variety.statUnit === 'percent') {
      return `${variety.statType} +${(value * 100).toFixed(1)}%`;
    }
    return `${variety.statType} +${Math.round(value)}`;
  }

  private getGemScore(gem: GemInstance): number {
    const qualityIndex = Math.max(0, QUALITY_UPGRADE_CHAIN.indexOf(gem.qualityId));
    return qualityIndex * 100 + (gem.isExotic ? 1000 : 0);
  }

  private hasExoticGem(item: EquipmentItem): boolean {
    return item.gemSockets.some(socket => {
      if (socket.gemUid === null) return false;
      const gem = this.inventory.get(socket.gemUid);
      return Boolean(gem?.isExotic);
    });
  }

  private getItemSetContribution(item: EquipmentItem): { setAffixId: string; level: number } | null {
    let best: { setAffixId: string; level: number } | null = null;

    for (const socket of item.gemSockets) {
      if (socket.gemUid === null) continue;
      const gem = this.inventory.get(socket.gemUid);
      if (!gem?.isExotic || !gem.setAffixId) continue;

      const level = SET_AFFIX_LEVEL_BY_QUALITY[gem.qualityId] || 1;
      if (!best || level > best.level) {
        best = { setAffixId: gem.setAffixId, level };
      }
    }

    return best;
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
