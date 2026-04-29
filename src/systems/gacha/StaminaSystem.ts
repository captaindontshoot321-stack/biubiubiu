/**
 * StaminaSystem — 体力系统
 *
 * 职责：
 * - 管理玩家体力值
 * - 自然恢复计时
 * - 消耗体力（进副本）
 * - 购买/领取体力
 *
 * Phase 2.8
 */

import { STAMINA_DATA } from '../../data/tables/stamina-data';

// ── 辅助：从配表读取单个值 ──

function getStaminaValue(key: string): number {
  const row = STAMINA_DATA[key];
  return row ? row.value : 0;
}

// ── 系统类 ──────────────────────────────────────

export class StaminaSystem {
  private current: number;
  private max: number;
  private regenInterval: number;   // ms
  private regenAmount: number;
  private regenTimer: number = 0;

  // 每日限制追踪
  private dailyFreeUsed: number = 0;
  private dailyAdUsed: number = 0;
  private onChange: (() => void) | null = null;

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  constructor() {
    this.max = getStaminaValue('sta_max');
    this.regenInterval = getStaminaValue('sta_regen_interval') * 1000; // 秒 → 毫秒
    this.regenAmount = getStaminaValue('sta_regen_amount');
    this.current = this.max; // 初始满体力
  }

  /** 获取当前体力 */
  getCurrent(): number {
    return this.current;
  }

  /** 获取体力上限 */
  getMax(): number {
    return this.max;
  }

  /** 获取体力百分比 */
  getPercent(): number {
    return this.current / this.max;
  }

  /**
   * 每帧更新自然恢复
   * @param delta 帧间隔（ms）
   */
  update(delta: number): void {
    if (this.current >= this.max) {
      this.regenTimer = 0;
      return;
    }

    this.regenTimer += delta;
    if (this.regenTimer >= this.regenInterval) {
      this.regenTimer -= this.regenInterval;
      this.current = Math.min(this.max, this.current + this.regenAmount);
      this.notifyChanged();
    }
  }

  /**
   * 消耗体力
   * @returns 是否成功
   */
  consume(amount: number): boolean {
    if (this.current < amount) return false;
    this.current -= amount;
    this.notifyChanged();
    return true;
  }

  /** 是否有足够体力 */
  canAfford(amount: number): boolean {
    return this.current >= amount;
  }

  /**
   * 领取每日免费体力
   * @returns 获得的体力量，0 表示次数已用完
   */
  claimDailyFree(): number {
    const maxTimes = getStaminaValue('sta_daily_free_times');
    if (this.dailyFreeUsed >= maxTimes) return 0;

    const amount = getStaminaValue('sta_daily_free');
    this.current += amount; // 可超上限
    this.dailyFreeUsed++;
    this.notifyChanged();
    return amount;
  }

  /**
   * 观看广告获取体力
   * @returns 获得的体力量，0 表示次数已用完
   */
  claimAdBonus(): number {
    const maxTimes = getStaminaValue('sta_ad_times');
    if (this.dailyAdUsed >= maxTimes) return 0;

    const amount = getStaminaValue('sta_ad_bonus');
    this.current += amount;
    this.dailyAdUsed++;
    this.notifyChanged();
    return amount;
  }

  /**
   * 钻石购买体力
   * @returns { cost, gained } 或 null（钻石不足由外部判断）
   */
  getDiamondPurchaseInfo(): { cost: number; gained: number } {
    return {
      cost: getStaminaValue('sta_diamond_cost'),
      gained: getStaminaValue('sta_diamond_amount'),
    };
  }

  /** 直接添加体力（购买成功后调用） */
  addStamina(amount: number): void {
    this.current += amount;
    this.notifyChanged();
  }

  /** 重置每日限制（每日重置时调用） */
  resetDaily(): void {
    this.dailyFreeUsed = 0;
    this.dailyAdUsed = 0;
    this.notifyChanged();
  }

  /** 获取下次恢复剩余时间（秒） */
  getNextRegenSeconds(): number {
    if (this.current >= this.max) return 0;
    return Math.max(0, (this.regenInterval - this.regenTimer) / 1000);
  }

  exportState(): {
    current: number;
    regenTimer: number;
    dailyFreeUsed: number;
    dailyAdUsed: number;
  } {
    return {
      current: this.current,
      regenTimer: this.regenTimer,
      dailyFreeUsed: this.dailyFreeUsed,
      dailyAdUsed: this.dailyAdUsed,
    };
  }

  importState(snapshot: {
    current: number;
    regenTimer: number;
    dailyFreeUsed: number;
    dailyAdUsed: number;
  } | null | undefined): void {
    if (!snapshot) return;

    this.current = Math.max(0, Math.floor(snapshot.current));
    this.regenTimer = Math.max(0, Math.floor(snapshot.regenTimer));
    this.dailyFreeUsed = Math.max(0, Math.floor(snapshot.dailyFreeUsed));
    this.dailyAdUsed = Math.max(0, Math.floor(snapshot.dailyAdUsed));
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
