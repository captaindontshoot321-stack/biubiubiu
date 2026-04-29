/**
 * game-state.ts — 跨场景共享的运行时状态
 *
 * 目标：
 * - 营地 ↔ 战斗切换时不丢失体力
 * - 副本掉落装备可带回营地
 * - 佣兵驻扎方案持续保留
 * - 记住当前出战配置
 */

import { AwakeningSystem } from '../systems/awakening/AwakeningSystem';
import { BondSystem } from '../systems/bond/BondSystem';
import { EquipmentSystem, type EquipmentSystemSnapshot } from '../systems/equipment/EquipmentSystem';
import { GemSystem, type GemSystemSnapshot } from '../systems/gem/GemSystem';
import { GachaSystem, type GachaSystemSnapshot } from '../systems/gacha/GachaSystem';
import { StaminaSystem } from '../systems/gacha/StaminaSystem';
import { ItemSystem, type ItemSystemSnapshot } from '../systems/item/ItemSystem';
import { MercenarySystem, type MercenarySystemSnapshot } from '../systems/mercenary/MercenarySystem';
import { ShopSystem, type ShopSystemSnapshot } from '../systems/shop/ShopSystem';
import { ShrineSystem } from '../systems/shrine/ShrineSystem';
import { TaskSystem, type TaskSystemSnapshot } from '../systems/task/TaskSystem';
import { WeaponSystem, type WeaponSystemSnapshot } from '../systems/weapon/WeaponSystem';
import type { AwakeningSystemSnapshot } from '../systems/awakening/AwakeningSystem';

export interface CampSelectionState {
  heroId: string;
  weaponId: string;
  chapterId: string;
  difficultyId: string;
}

export interface ProgressionState {
  clearedChapters: string[];
  clearedDifficulties: string[];
  bestRatings: Record<string, string>;
}

interface StaminaSystemSnapshot {
  current: number;
  regenTimer: number;
  dailyFreeUsed: number;
  dailyAdUsed: number;
}

interface GameStateSnapshot {
  version: number;
  savedAt: string;
  campSelection: CampSelectionState;
  progression: ProgressionState;
  codexSeenEntryIds?: string[];
  talentSeenEntryIds?: string[];
  equipment: EquipmentSystemSnapshot;
  gems: GemSystemSnapshot;
  gacha: GachaSystemSnapshot;
  items: ItemSystemSnapshot;
  stamina: StaminaSystemSnapshot;
  weapon: WeaponSystemSnapshot;
  mercenary: MercenarySystemSnapshot;
  shrine: { level: number; faith: number };
  awakening: AwakeningSystemSnapshot;
  shop: ShopSystemSnapshot;
  task: TaskSystemSnapshot;
}

const GAME_STATE_STORAGE_KEY = 'seven-tk-game-state';
const GAME_STATE_STORAGE_VERSION = 1;

function getStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

class GameState {
  readonly equipmentSystem = new EquipmentSystem();
  readonly staminaSystem = new StaminaSystem();
  readonly itemSystem = new ItemSystem();
  readonly mercenarySystem = new MercenarySystem();
  readonly weaponSystem = new WeaponSystem();
  readonly gemSystem = new GemSystem();
  readonly gachaSystem = new GachaSystem();
  readonly bondSystem = new BondSystem();
  readonly shrineSystem = new ShrineSystem();
  readonly awakeningSystem = new AwakeningSystem();
  readonly shopSystem = new ShopSystem();
  readonly taskSystem = new TaskSystem();

  readonly campSelection: CampSelectionState = {
    heroId: 'hero_shadow_knight',
    weaponId: '',
    chapterId: 'chapter_1',
    difficultyId: 'diff_easy',
  };

  readonly progression: ProgressionState = {
    clearedChapters: [],
    clearedDifficulties: [],
    bestRatings: {},
  };

  readonly codexSeenEntryIds = new Set<string>();
  readonly talentSeenEntryIds = new Set<string>();

  private initialized = false;
  private persistenceSuspended = false;

  ensureInitialized(): void {
    if (this.initialized) return;

    this.itemSystem.ensureInitialized();
    this.gachaSystem.bindItemSystem(this.itemSystem);
    this.weaponSystem.bindItemSystem(this.itemSystem);
    this.shopSystem.bindItemSystem(this.itemSystem);
    this.taskSystem.bindItemSystem(this.itemSystem);
    this.mercenarySystem.initDefaultMercenaries();
    this.mercenarySystem.autoDeployAll();
    this.gemSystem.ensureStarterGems(10);
    this.bindPersistenceHooks();
    const restored = this.restoreFromStorage();
    this.initialized = true;

    if (!restored) {
      this.saveToStorage();
    }
  }

  setCampSelection(partial: Partial<CampSelectionState>): void {
    Object.assign(this.campSelection, partial);
    this.saveToStorage();
  }

  isConditionMet(condition: string): boolean {
    if (!condition || condition === 'default') return true;

    if (condition.startsWith('clear_chapter_')) {
      return this.progression.clearedChapters.includes(condition.replace('clear_', ''));
    }

    const difficultyMap: Record<string, string> = {
      clear_easy: 'diff_easy',
      clear_normal: 'diff_normal',
      clear_hard: 'diff_hard',
      clear_hell: 'diff_hell',
    };

    const difficultyId = difficultyMap[condition];
    if (difficultyId) {
      return this.progression.clearedDifficulties.includes(difficultyId);
    }

    if (condition.startsWith('shrine_lv_')) {
      const target = Number(condition.replace('shrine_lv_', '')) || 0;
      return this.shrineSystem.getLevel() >= target;
    }

    if (condition.startsWith('shrine_level_')) {
      const target = Number(condition.replace('shrine_level_', '')) || 0;
      return this.shrineSystem.getLevel() >= target;
    }

    return false;
  }

  recordDungeonClear(chapterId: string, difficultyId: string, rating: string): void {
    if (!this.progression.clearedChapters.includes(chapterId)) {
      this.progression.clearedChapters.push(chapterId);
    }

    if (!this.progression.clearedDifficulties.includes(difficultyId)) {
      this.progression.clearedDifficulties.push(difficultyId);
    }

    const key = `${chapterId}:${difficultyId}`;
    const order: Record<string, number> = { C: 1, B: 2, A: 3, S: 4 };
    const previous = this.progression.bestRatings[key];
    if (!previous || order[rating] > order[previous]) {
      this.progression.bestRatings[key] = rating;
    }

    this.taskSystem.recordProgress('clearDungeon', 1);
    this.saveToStorage();
  }

  getBestRating(chapterId: string, difficultyId: string): string | null {
    return this.progression.bestRatings[`${chapterId}:${difficultyId}`] || null;
  }

  hasSeenCodexEntry(entryId: string): boolean {
    return this.codexSeenEntryIds.has(entryId);
  }

  markCodexEntriesSeen(entryIds: string[]): void {
    let changed = false;
    for (const entryId of entryIds) {
      if (!entryId || this.codexSeenEntryIds.has(entryId)) {
        continue;
      }
      this.codexSeenEntryIds.add(entryId);
      changed = true;
    }
    if (changed) {
      this.saveToStorage();
    }
  }

  hasSeenTalentEntry(entryId: string): boolean {
    return this.talentSeenEntryIds.has(entryId);
  }

  markTalentEntriesSeen(entryIds: string[]): void {
    let changed = false;
    for (const entryId of entryIds) {
      if (!entryId || this.talentSeenEntryIds.has(entryId)) {
        continue;
      }
      this.talentSeenEntryIds.add(entryId);
      changed = true;
    }
    if (changed) {
      this.saveToStorage();
    }
  }

  private bindPersistenceHooks(): void {
    const persist = () => this.saveToStorage();
    this.equipmentSystem.setChangeListener(persist);
    this.gemSystem.setChangeListener(persist);
    this.gachaSystem.setChangeListener(persist);
    this.itemSystem.setChangeListener(persist);
    this.staminaSystem.setChangeListener(persist);
    this.weaponSystem.setChangeListener(persist);
    this.mercenarySystem.setChangeListener(persist);
    this.shrineSystem.setChangeListener(persist);
    this.awakeningSystem.setChangeListener(persist);
    this.shopSystem.setChangeListener(persist);
    this.taskSystem.setChangeListener(persist);
  }

  private saveToStorage(): void {
    if (this.persistenceSuspended) return;

    const storage = getStorage();
    if (!storage) return;

    try {
      storage.setItem(GAME_STATE_STORAGE_KEY, JSON.stringify(this.createSnapshot()));
    } catch {
      // 忽略存储失败，保持运行时继续可玩。
    }
  }

  private restoreFromStorage(): boolean {
    const storage = getStorage();
    if (!storage) return false;

    const raw = storage.getItem(GAME_STATE_STORAGE_KEY);
    if (!raw) return false;

    try {
      const snapshot = JSON.parse(raw) as GameStateSnapshot;
      if (!snapshot || snapshot.version !== GAME_STATE_STORAGE_VERSION) {
        return false;
      }

      this.persistenceSuspended = true;
      this.applySnapshot(snapshot);
      this.persistenceSuspended = false;
      return true;
    } catch {
      this.persistenceSuspended = false;
      return false;
    }
  }

  private createSnapshot(): GameStateSnapshot {
    return {
      version: GAME_STATE_STORAGE_VERSION,
      savedAt: new Date().toISOString(),
      campSelection: { ...this.campSelection },
      progression: {
        clearedChapters: [...this.progression.clearedChapters],
        clearedDifficulties: [...this.progression.clearedDifficulties],
        bestRatings: { ...this.progression.bestRatings },
      },
      codexSeenEntryIds: [...this.codexSeenEntryIds],
      talentSeenEntryIds: [...this.talentSeenEntryIds],
      equipment: this.equipmentSystem.exportState(),
      gems: this.gemSystem.exportState(),
      gacha: this.gachaSystem.exportState(),
      items: this.itemSystem.exportState(),
      stamina: this.staminaSystem.exportState(),
      weapon: this.weaponSystem.exportState(),
      mercenary: this.mercenarySystem.exportState(),
      shrine: this.shrineSystem.exportState(),
      awakening: this.awakeningSystem.exportState(),
      shop: this.shopSystem.exportState(),
      task: this.taskSystem.exportState(),
    };
  }

  private applySnapshot(snapshot: GameStateSnapshot): void {
    Object.assign(this.campSelection, snapshot.campSelection || {});

    this.progression.clearedChapters.splice(0, this.progression.clearedChapters.length, ...(snapshot.progression?.clearedChapters || []));
    this.progression.clearedDifficulties.splice(0, this.progression.clearedDifficulties.length, ...(snapshot.progression?.clearedDifficulties || []));
    Object.keys(this.progression.bestRatings).forEach((key) => delete this.progression.bestRatings[key]);
    Object.assign(this.progression.bestRatings, snapshot.progression?.bestRatings || {});
    this.codexSeenEntryIds.clear();
    for (const entryId of snapshot.codexSeenEntryIds || []) {
      if (entryId) {
        this.codexSeenEntryIds.add(entryId);
      }
    }
    this.talentSeenEntryIds.clear();
    for (const entryId of snapshot.talentSeenEntryIds || []) {
      if (entryId) {
        this.talentSeenEntryIds.add(entryId);
      }
    }

    this.equipmentSystem.importState(snapshot.equipment);
    this.gemSystem.importState(snapshot.gems);
    this.gachaSystem.importState(snapshot.gacha);
    this.itemSystem.importState(snapshot.items);
    this.staminaSystem.importState(snapshot.stamina);
    this.weaponSystem.importState(snapshot.weapon);
    this.mercenarySystem.importState(snapshot.mercenary);
    this.shrineSystem.importState(snapshot.shrine);
    this.awakeningSystem.importState(snapshot.awakening);
    this.shopSystem.importState(snapshot.shop);
    this.taskSystem.importState(snapshot.task);
  }
}

type GlobalStateStore = typeof globalThis & {
  __SEVEN_TK_GAME_STATE__?: GameState;
};

export function getGameState(): GameState {
  const store = globalThis as GlobalStateStore;
  if (!store.__SEVEN_TK_GAME_STATE__) {
    store.__SEVEN_TK_GAME_STATE__ = new GameState();
  }

  const state = store.__SEVEN_TK_GAME_STATE__;
  state.ensureInitialized();
  return state;
}
