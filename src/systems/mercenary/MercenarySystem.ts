/**
 * MercenarySystem — 佣兵系统
 *
 * 职责：
 * - 管理佣兵拥有列表（MVP: 默认拥有 3 个 R 佣兵）
 * - 管理 3 个驻扎槽位
 * - 叠加驻扎佣兵的异常赋予概率到英雄
 * - 追踪登场 CD 并判定是否可以登场
 * - 支持连锁登场（异常触发→佣兵登场→再触发异常→连锁登场）
 *
 * Phase 2.2 — 基础佣兵系统（无帐篷属性附加、无升星、无觉醒）
 */

import type { BaseStats } from '../../types';
import { MERCENARY_DATA, type MercenaryRow } from '../../data/tables/mercenary-data';
import { MERCENARY_STAR_DATA, type MercenaryStarRow } from '../../data/tables/mercenary-star-data';
import { MERCENARY_AWAKENING_DATA, type MercenaryAwakeningRow } from '../../data/tables/mercenary-awakening-data';
import { TENT_LEVEL_DATA } from '../../data/tables/tent-level-data';

// ── 类型定义 ──────────────────────────────────────

/** 佣兵运行时状态 */
export interface MercenaryRuntimeState {
  /** 佣兵配置 ID */
  mercId: string;
  /** 当前星级 */
  star: number;
  /** 重复卡数量 */
  duplicateCount: number;
  /** 觉醒分支ID（场外永久） */
  awakeningBranchId: string | null;
}

/** 驻扎槽位 */
export interface DeploySlot {
  /** 槽位索引 (0/1/2) */
  index: number;
  /** 驻扎的佣兵 ID（空则为 null） */
  mercId: string | null;
  /** 当前登场 CD 剩余时间（ms），0 = 就绪 */
  cdRemaining: number;
  /** 最近一次登场是否已使用（本轮连锁判定用） */
  usedInChain: boolean;
}

/** 登场请求结果 */
export interface MercenaryEnterRequest {
  mercId: string;
  config: MercenaryRow;
  slotIndex: number;
  /** 触发位置 */
  triggerX: number;
  triggerY: number;
}

export interface MercenarySystemSnapshot {
  owned: MercenaryRuntimeState[];
  deployPlan: Array<string | null>;
  tentLevel: number;
}

// ── 常量 ──────────────────────────────────────

const MAX_DEPLOY_SLOTS = 3;
const QUALITY_RANK: Record<string, number> = { R: 1, SR: 2, SSR: 3, UR: 4 };

// ── 系统类 ──────────────────────────────────────

export class MercenarySystem {
  /** 拥有的佣兵 */
  private owned: Map<string, MercenaryRuntimeState> = new Map();

  /** 3 个驻扎槽位 */
  private deploySlots: DeploySlot[] = [];

  /** 配置缓存 */
  private configs: Map<string, MercenaryRow> = new Map();
  /** 升星配置缓存 */
  private starConfigs: Map<number, MercenaryStarRow> = new Map();
  /** 觉醒配置缓存 */
  private awakeningConfigs: Map<string, MercenaryAwakeningRow[]> = new Map();

  /** 帐篷等级（基础版先做 1~20 级） */
  private tentLevel: number = 1;
  private onChange: (() => void) | null = null;

  constructor() {
    for (const [id, row] of Object.entries(MERCENARY_DATA)) {
      this.configs.set(id, row);
    }
    for (const row of Object.values(MERCENARY_STAR_DATA)) {
      this.starConfigs.set(row.starLevel, row);
    }
    for (const row of Object.values(MERCENARY_AWAKENING_DATA)) {
      const list = this.awakeningConfigs.get(row.mercenaryId) || [];
      list.push(row);
      this.awakeningConfigs.set(row.mercenaryId, list);
    }

    // 初始化 3 个空驻扎槽位
    for (let i = 0; i < MAX_DEPLOY_SLOTS; i++) {
      this.deploySlots.push({
        index: i,
        mercId: null,
        cdRemaining: 0,
        usedInChain: false,
      });
    }
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  /** 初始化默认佣兵（MVP: 拥有全部 3 个 R 佣兵） */
  initDefaultMercenaries(): void {
    let changed = false;
    for (const [id, config] of this.configs.entries()) {
      if (config.quality === 'R') {
        if (!this.owned.has(id)) {
          this.owned.set(id, {
            mercId: id,
            star: config.initStar,
            duplicateCount: 0,
            awakeningBranchId: null,
          });
          changed = true;
        }
      }
    }
    if (changed) {
      this.notifyChanged();
    }
  }

  /** 默认驻扎方案（优先选择当前英雄可用且品质/星级更高的佣兵） */
  autoDeployAll(heroJob: string = 'all'): void {
    const ownedList = this.getOwnedMercenariesForJob(heroJob)
      .sort((a, b) => {
        const qa = QUALITY_RANK[this.getConfig(a.mercId)?.quality || 'R'] || 0;
        const qb = QUALITY_RANK[this.getConfig(b.mercId)?.quality || 'R'] || 0;
        if (qb !== qa) return qb - qa;
        return b.star - a.star;
      })
      .map(entry => entry.mercId);

    for (let i = 0; i < MAX_DEPLOY_SLOTS; i++) {
      this.deploySlots[i].mercId = ownedList[i] || null;
      this.deploySlots[i].cdRemaining = 0;
      this.deploySlots[i].usedInChain = false;
    }
    this.notifyChanged();
  }

  /** 批量设置驻扎方案（用于营地 -> 战斗透传） */
  setDeployPlan(mercIds: Array<string | null>): void {
    for (let i = 0; i < MAX_DEPLOY_SLOTS; i++) {
      this.deploySlots[i].mercId = mercIds[i] || null;
      this.deploySlots[i].cdRemaining = 0;
      this.deploySlots[i].usedInChain = false;
    }
    this.notifyChanged();
  }

  /** 获取当前驻扎方案 */
  getDeployPlan(): Array<string | null> {
    return this.deploySlots.map(slot => slot.mercId);
  }

  /** 设置指定槽位的佣兵 */
  setDeploySlot(slotIndex: number, mercId: string | null, heroJob: string = 'all'): boolean {
    if (slotIndex < 0 || slotIndex >= MAX_DEPLOY_SLOTS) return false;
    if (mercId && !this.owned.has(mercId)) return false;
    if (mercId && !this.isMercenaryCompatibleWithJob(mercId, heroJob)) return false;

    // 检查不能重复驻扎
    if (mercId) {
      for (const slot of this.deploySlots) {
        if (slot.index !== slotIndex && slot.mercId === mercId) {
          return false; // 已在其他槽位
        }
      }
    }

    this.deploySlots[slotIndex].mercId = mercId;
    this.notifyChanged();
    return true;
  }

  isMercenaryCompatibleWithJob(mercId: string, heroJob: string = 'all'): boolean {
    const config = this.configs.get(mercId);
    if (!config) return false;
    return config.classLimit === 'all' || heroJob === 'all' || config.classLimit === heroJob;
  }

  getOwnedMercenariesForJob(heroJob: string = 'all'): MercenaryRuntimeState[] {
    return this.getOwnedMercenaries().filter(entry => this.isMercenaryCompatibleWithJob(entry.mercId, heroJob));
  }

  sanitizeDeployPlan(heroJob: string = 'all'): void {
    const used = new Set<string>();
    let changed = false;
    for (const slot of this.deploySlots) {
      const mercId = slot.mercId;
      if (!mercId) continue;
      if (!this.owned.has(mercId) || !this.isMercenaryCompatibleWithJob(mercId, heroJob) || used.has(mercId)) {
        slot.mercId = null;
        changed = true;
        continue;
      }
      used.add(mercId);
    }
    if (changed) {
      this.notifyChanged();
    }
  }

  /** 获取驻扎槽位列表 */
  getDeploySlots(): readonly DeploySlot[] {
    return this.deploySlots;
  }

  /** 获取佣兵配置 */
  getConfig(mercId: string): MercenaryRow | undefined {
    return this.configs.get(mercId);
  }

  /** 获取所有已拥有佣兵 */
  getOwnedMercenaries(): MercenaryRuntimeState[] {
    return Array.from(this.owned.values());
  }

  getMercenaryState(mercId: string): MercenaryRuntimeState | undefined {
    return this.owned.get(mercId);
  }

  getAwakeningBranch(mercId: string): MercenaryAwakeningRow | null {
    const branchId = this.owned.get(mercId)?.awakeningBranchId;
    if (!branchId) return null;
    return MERCENARY_AWAKENING_DATA[branchId] || null;
  }

  getAwakeningOptions(mercId: string): MercenaryAwakeningRow[] {
    return this.awakeningConfigs.get(mercId) || [];
  }

  tryAwakenMercenary(mercId: string): MercenaryAwakeningRow | null {
    const state = this.owned.get(mercId);
    if (!state || !this.isAwakeningEligible(mercId)) return null;

    const options = this.getAwakeningOptions(mercId);
    if (options.length === 0) return null;

    const total = options.reduce((sum, row) => sum + Math.max(1, row.rollWeight), 0);
    let roll = Math.random() * total;
    let selected = options[0];
    for (const row of options) {
      roll -= Math.max(1, row.rollWeight);
      if (roll <= 0) {
        selected = row;
        break;
      }
    }

    state.awakeningBranchId = selected.id;
    this.notifyChanged();
    return selected;
  }

  getAwakeningStatusText(mercId: string): string {
    const branch = this.getAwakeningBranch(mercId);
    return branch ? branch.name : '未觉醒';
  }

  getStarUpgradeCost(mercId: string): number {
    const state = this.owned.get(mercId);
    if (!state || state.star >= 10) return 0;
    return this.starConfigs.get(state.star + 1)?.goldCost || 0;
  }

  getRequiredDuplicates(mercId: string): number {
    const state = this.owned.get(mercId);
    if (!state || state.star >= 10) return 0;
    return this.starConfigs.get(state.star + 1)?.requiredDuplicates || 0;
  }

  getStarNote(mercId: string): string {
    const state = this.owned.get(mercId);
    if (!state) return '';
    return this.starConfigs.get(state.star)?.note || '';
  }

  tryUpgradeStar(mercId: string, consumeGold: (amount: number) => boolean): boolean {
    const state = this.owned.get(mercId);
    if (!state || state.star >= 10) return false;

    const next = this.starConfigs.get(state.star + 1);
    if (!next) return false;
    if (state.duplicateCount < next.requiredDuplicates) return false;
    if (next.goldCost > 0 && !consumeGold(next.goldCost)) return false;

    state.duplicateCount -= next.requiredDuplicates;
    state.star = next.starLevel;
    this.notifyChanged();
    return true;
  }

  isExtraAttackUnlocked(mercId: string): boolean {
    return this.getExtraAttackCount(mercId) > 0;
  }

  getExtraAttackCount(mercId: string): number {
    const state = this.owned.get(mercId);
    if (!state) return 0;
    const starExtra = this.starConfigs.get(state.star)?.extraAttackUnlocked ? 1 : 0;
    const awakenExtra = this.getAwakeningBranch(mercId)?.extraHits || 0;
    return starExtra + awakenExtra;
  }

  isAwakeningEligible(mercId: string): boolean {
    const state = this.owned.get(mercId);
    if (!state) return false;
    return this.starConfigs.get(state.star)?.awakeningEligible || false;
  }

  getSkillDamageScale(mercId: string): number {
    const state = this.owned.get(mercId);
    if (!state) return 1;
    const bonus = this.starConfigs.get(state.star)?.statBonusPct || 0;
    const awakenBonus = this.getAwakeningBranch(mercId)?.skillDamagePct || 0;
    return 1 + bonus + awakenBonus;
  }

  getBattleCd(mercId: string): number {
    const config = this.configs.get(mercId);
    const state = this.owned.get(mercId);
    if (!config || !state) return 60;
    const reduce = this.starConfigs.get(state.star)?.cdReductionSec || 0;
    return Math.max(12, config.baseCd - reduce);
  }

  getTentLevel(): number {
    return this.tentLevel;
  }

  getTentRatio(): number {
    return TENT_LEVEL_DATA[`tent_lv_${this.tentLevel}`]?.ratio || 0.05;
  }

  getTentUpgradeCost(): number {
    return TENT_LEVEL_DATA[`tent_lv_${this.tentLevel}`]?.upgradeGold || 0;
  }

  tryUpgradeTent(consumeGold: (amount: number) => boolean): boolean {
    if (this.tentLevel >= 20) return false;

    const cost = this.getTentUpgradeCost();
    if (cost > 0 && !consumeGold(cost)) {
      return false;
    }

    this.tentLevel += 1;
    this.notifyChanged();
    return true;
  }

  getTentStatBonus(): Partial<BaseStats> {
    const ratio = this.getTentRatio();
    let totalAttack = 0;
    let totalHp = 0;
    let totalDefense = 0;

    for (const slot of this.deploySlots) {
      if (!slot.mercId) continue;
      const config = this.configs.get(slot.mercId);
      if (!config) continue;

      const starPct = this.starConfigs.get(this.owned.get(slot.mercId)?.star || config.initStar)?.statBonusPct || 0;
      const awakenPct = this.getAwakeningBranch(slot.mercId)?.statBonusPct || 0;
      const bonusPct = starPct + awakenPct;
      totalAttack += Math.round(config.attack * (1 + bonusPct));
      totalHp += Math.round(config.hp * (1 + bonusPct));
      totalDefense += Math.round(config.defense * (1 + bonusPct));
    }

    const bonusHp = Math.round(totalHp * ratio);
    return {
      attack: Math.round(totalAttack * ratio),
      maxHp: bonusHp,
      hp: bonusHp,
      defense: Math.round(totalDefense * ratio),
    };
  }

  /** 添加/解锁佣兵 */
  addOwnedMercenary(mercId: string): void {
    const existing = this.owned.get(mercId);
    if (existing) {
      existing.duplicateCount += 1;
      this.notifyChanged();
      return;
    }

    const config = this.configs.get(mercId);
    if (!config) return;

    this.owned.set(mercId, {
      mercId,
      star: config.initStar,
      duplicateCount: 0,
      awakeningBranchId: null,
    });
    this.notifyChanged();
  }

  exportState(): MercenarySystemSnapshot {
    return {
      owned: this.getOwnedMercenaries().map((entry) => ({ ...entry })),
      deployPlan: this.getDeployPlan(),
      tentLevel: this.tentLevel,
    };
  }

  importState(snapshot: MercenarySystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.owned.clear();
    for (const entry of snapshot.owned || []) {
      if (!this.configs.has(entry.mercId)) continue;
      this.owned.set(entry.mercId, { ...entry });
    }

    this.tentLevel = Math.max(1, Math.min(20, Math.floor(snapshot.tentLevel || 1)));
    this.setDeployPlan(snapshot.deployPlan || []);
  }

  private notifyChanged(): void {
    this.onChange?.();
  }

  /**
   * 获取所有驻扎佣兵叠加的异常赋予概率
   * 
   * @returns Map<异常类型, 叠加触发率>
   */
  getGrantedAbnormalRates(): Map<string, number> {
    const rates = new Map<string, number>();

    for (const slot of this.deploySlots) {
      if (!slot.mercId) continue;
      const config = this.configs.get(slot.mercId);
      if (!config) continue;

      const existing = rates.get(config.grantAbnormal) || 0;
      const bonus = this.starConfigs.get(this.owned.get(slot.mercId)?.star || config.initStar)?.grantRateBonus || 0;
      const awakenBonus = this.getAwakeningBranch(slot.mercId)?.grantRateBonus || 0;
      rates.set(config.grantAbnormal, existing + config.grantRate + bonus + awakenBonus);
    }

    return rates;
  }

  /**
   * 更新所有驻扎槽位的 CD（每帧调用）
   */
  updateCooldowns(delta: number): void {
    for (const slot of this.deploySlots) {
      if (slot.cdRemaining > 0) {
        slot.cdRemaining = Math.max(0, slot.cdRemaining - delta);
      }
    }
  }

  /** 每次进入战斗前重置本局状态 */
  resetBattleState(): void {
    for (const slot of this.deploySlots) {
      slot.cdRemaining = 0;
      slot.usedInChain = false;
    }
  }

  /**
   * 当异常状态触发时，检查是否有佣兵可以登场
   *
   * @param abnormalType 触发的异常类型
   * @param triggerX 触发位置 X
   * @param triggerY 触发位置 Y
   * @returns 登场请求列表（可能多个，用于连锁）
   */
  checkEnterOnAbnormal(
    abnormalType: string,
    triggerX: number,
    triggerY: number,
  ): MercenaryEnterRequest[] {
    const requests: MercenaryEnterRequest[] = [];

    for (const slot of this.deploySlots) {
      if (!slot.mercId) continue;
      if (slot.cdRemaining > 0) continue;
      if (slot.usedInChain) continue; // 本轮连锁已用过

      const config = this.configs.get(slot.mercId);
      if (!config) continue;

      // 检查触发条件是否匹配
      if (config.triggerCondition !== abnormalType) continue;

      requests.push({
        mercId: slot.mercId,
        config,
        slotIndex: slot.index,
        triggerX,
        triggerY,
      });

      // 标记已用于本轮连锁
      slot.usedInChain = true;

      // 设置 CD
      slot.cdRemaining = this.getBattleCd(slot.mercId) * 1000; // 秒 → 毫秒

      // 每轮连锁每佣兵最多登场 1 次，但可以多佣兵同时登场
      break;
    }

    return requests;
  }

  /** 重置连锁标记（每次连锁结算完毕后调用） */
  resetChainFlags(): void {
    for (const slot of this.deploySlots) {
      slot.usedInChain = false;
    }
  }

  /**
   * 检查是否所有驻扎佣兵都在本轮连锁中登场了（完美连锁判定）
   */
  isPerfectChain(): boolean {
    let deployed = 0;
    let entered = 0;
    for (const slot of this.deploySlots) {
      if (slot.mercId) {
        deployed++;
        if (slot.usedInChain) entered++;
      }
    }
    return deployed >= 3 && entered >= 3;
  }
}
