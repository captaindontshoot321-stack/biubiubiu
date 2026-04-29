import { SHRINE_LEVEL_DATA, type ShrineLevelRow } from '../../data/tables/shrine-level-data';
import type { BaseStats } from '../../types';

export interface ShrineRuntimeState {
  level: number;
  faith: number;
}

export class ShrineSystem {
  private readonly levels: ShrineLevelRow[];
  private readonly state: ShrineRuntimeState = {
    level: 0,
    faith: 0,
  };
  private onChange: (() => void) | null = null;

  constructor() {
    this.levels = Object.values(SHRINE_LEVEL_DATA).sort((a, b) => a.level - b.level);
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  getLevel(): number {
    return this.state.level;
  }

  getFaith(): number {
    return this.state.faith;
  }

  addFaith(amount: number): number {
    const gain = Math.max(0, Math.floor(amount));
    this.state.faith += gain;
    this.notifyChanged();
    return gain;
  }

  getFaithFromHeroQuality(quality: string): number {
    const map: Record<string, number> = {
      SR: 10,
      SSR: 50,
      UR: 200,
    };
    return map[quality] || 0;
  }

  getUpgradeCost(): number {
    return this.getNextLevelRow()?.faithCost || 0;
  }

  getNextLevelPreview(): ShrineLevelRow | null {
    return this.getNextLevelRow();
  }

  getAccumulatedBonusPreview(): { attackPct: number; hpPct: number; defensePct: number; rageGainPct: number } {
    return this.getAccumulatedBonus();
  }

  tryUpgrade(): boolean {
    const next = this.getNextLevelRow();
    if (!next) return false;
    if (this.state.faith < next.faithCost) return false;

    this.state.faith -= next.faithCost;
    this.state.level = next.level;
    this.notifyChanged();
    return true;
  }

  exportState(): ShrineRuntimeState {
    return {
      level: this.state.level,
      faith: this.state.faith,
    };
  }

  importState(snapshot: ShrineRuntimeState | null | undefined): void {
    if (!snapshot) return;

    this.state.level = Math.max(0, Math.floor(snapshot.level));
    this.state.faith = Math.max(0, Math.floor(snapshot.faith));
  }

  isAwakeningUnlocked(): boolean {
    return this.state.level >= 10 || this.getCurrentLevelRow()?.unlockAwakening === true;
  }

  getBattleStatBonus(baseStats: BaseStats): Partial<BaseStats> {
    const totals = this.getAccumulatedBonus();
    const hp = Math.round(baseStats.maxHp * totals.hpPct);
    return {
      attack: Math.round(baseStats.attack * totals.attackPct),
      defense: Math.round(baseStats.defense * totals.defensePct),
      maxHp: hp,
      hp,
    };
  }

  getRageGainMultiplier(): number {
    return 1 + this.getAccumulatedBonus().rageGainPct;
  }

  getSummaryText(): string {
    const next = this.getNextLevelRow();
    const totals = this.getAccumulatedBonus();
    return [
      `Shrine Lv.${this.state.level}`,
      `Faith ${this.state.faith}${next ? `/${next.faithCost}` : ''}`,
      `ATK+${Math.round(totals.attackPct * 100)}% HP+${Math.round(totals.hpPct * 100)}% DEF+${Math.round(totals.defensePct * 100)}%`,
      `Rage+${Math.round(totals.rageGainPct * 100)}%${this.isAwakeningUnlocked() ? ' · Awakening ON' : ''}`,
    ].join(' · ');
  }

  private getCurrentLevelRow(): ShrineLevelRow | null {
    return this.levels.find(row => row.level === this.state.level) || null;
  }

  private getNextLevelRow(): ShrineLevelRow | null {
    return this.levels.find(row => row.level === this.state.level + 1) || null;
  }

  private getAccumulatedBonus(): { attackPct: number; hpPct: number; defensePct: number; rageGainPct: number } {
    return this.levels
      .filter(row => row.level <= this.state.level)
      .reduce((sum, row) => {
        sum.attackPct += row.attackPct || 0;
        sum.hpPct += row.hpPct || 0;
        sum.defensePct += row.defensePct || 0;
        sum.rageGainPct += row.rageGainPct || 0;
        return sum;
      }, { attackPct: 0, hpPct: 0, defensePct: 0, rageGainPct: 0 });
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
