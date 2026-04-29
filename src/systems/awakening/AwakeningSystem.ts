import { AWAKENING_BRANCH_DATA, type AwakeningBranchRow } from '../../data/tables/awakening-branch-data';
import type { BaseStats } from '../../types';

const SHARED_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export interface BattleAwakeningState {
  heroId: string;
  branchId: string | null;
  divine: boolean;
}

export interface AwakeningSystemSnapshot {
  outsideAssignments: Record<string, string>;
  sharedCooldownEndsAt: number;
  battleState: BattleAwakeningState | null;
}

export class AwakeningSystem {
  private readonly branches: AwakeningBranchRow[];
  private readonly outsideAssignments = new Map<string, string>();
  private battleState: BattleAwakeningState | null = null;
  private sharedCooldownEndsAt = 0;
  private onChange: (() => void) | null = null;

  constructor() {
    this.branches = Object.values(AWAKENING_BRANCH_DATA);
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  startBattle(heroId: string): void {
    this.battleState = { heroId, branchId: null, divine: false };
    this.notifyChanged();
  }

  hasBattleAwakened(heroId: string): boolean {
    return this.battleState?.heroId === heroId && Boolean(this.battleState.branchId);
  }

  getBranches(heroId: string): AwakeningBranchRow[] {
    return this.branches.filter(row => row.heroId === heroId);
  }

  getOutsideBranch(heroId: string): AwakeningBranchRow | null {
    const id = this.outsideAssignments.get(heroId);
    if (!id) return null;
    return AWAKENING_BRANCH_DATA[id] || null;
  }

  getSharedCooldownRemainingMs(): number {
    return Math.max(0, this.sharedCooldownEndsAt - Date.now());
  }

  isSharedCooldownReady(): boolean {
    return this.getSharedCooldownRemainingMs() <= 0;
  }

  consumeSharedCooldown(): void {
    this.sharedCooldownEndsAt = Date.now() + SHARED_COOLDOWN_MS;
    this.notifyChanged();
  }

  getSharedCooldownText(): string {
    const remaining = this.getSharedCooldownRemainingMs();
    if (remaining <= 0) {
      return 'Awaken CD Ready';
    }

    const totalMinutes = Math.ceil(remaining / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `Awaken CD ${hours}h ${minutes}m`;
  }

  canRollOutsideAwakening(heroId: string, shrineUnlocked: boolean, bondActive: boolean): { ok: boolean; reason: string } {
    if (!heroId) {
      return { ok: false, reason: 'Hero unavailable' };
    }
    if (!shrineUnlocked) {
      return { ok: false, reason: 'Need Shrine Lv.10' };
    }
    if (!bondActive) {
      return { ok: false, reason: 'Need active awakening bond' };
    }
    if (!this.isSharedCooldownReady()) {
      return { ok: false, reason: this.getSharedCooldownText() };
    }
    if (this.getBranches(heroId).length === 0) {
      return { ok: false, reason: 'No awakening branches' };
    }
    return { ok: true, reason: 'OK' };
  }

  rollOutsideAwakening(heroId: string, shrineUnlocked: boolean, bondActive: boolean = true): AwakeningBranchRow | null {
    const gate = this.canRollOutsideAwakening(heroId, shrineUnlocked, bondActive);
    if (!gate.ok) return null;

    const options = this.getBranches(heroId);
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

    this.outsideAssignments.set(heroId, selected.id);
    this.consumeSharedCooldown();
    return selected;
  }

  drawBattleChoices(heroId: string, count: number = 2): AwakeningBranchRow[] {
    const options = [...this.getBranches(heroId)];
    const result: AwakeningBranchRow[] = [];
    while (options.length > 0 && result.length < count) {
      const idx = Math.floor(Math.random() * options.length);
      result.push(options.splice(idx, 1)[0]);
    }
    return result;
  }

  activateBattleBranch(heroId: string, branchId: string, divine: boolean): AwakeningBranchRow | null {
    const branch = AWAKENING_BRANCH_DATA[branchId];
    if (!branch) return null;
    this.battleState = { heroId, branchId, divine };
    this.notifyChanged();
    return branch;
  }

  getBattleBranch(): AwakeningBranchRow | null {
    const id = this.battleState?.branchId;
    if (!id) return null;

    return AWAKENING_BRANCH_DATA[id] || null;
  }

  exportState(): AwakeningSystemSnapshot {
    return {
      outsideAssignments: Object.fromEntries(this.outsideAssignments.entries()),
      sharedCooldownEndsAt: this.sharedCooldownEndsAt,
      battleState: this.battleState ? { ...this.battleState } : null,
    };
  }

  importState(snapshot: AwakeningSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.outsideAssignments.clear();
    for (const [heroId, branchId] of Object.entries(snapshot.outsideAssignments || {})) {
      if (AWAKENING_BRANCH_DATA[branchId]) {
        this.outsideAssignments.set(heroId, branchId);
      }
    }

    this.sharedCooldownEndsAt = Math.max(0, Math.floor(snapshot.sharedCooldownEndsAt || 0));
    this.battleState = snapshot.battleState ? { ...snapshot.battleState } : null;
  }

  getBattleStatBonus(baseStats: BaseStats): Partial<BaseStats> {
    const branch = this.getBattleBranch();
    if (!branch) return {};

    const mult = this.battleState?.divine ? 1.5 : 1;
    const hp = Math.round(baseStats.maxHp * branch.hpPct * mult);
    return {
      attack: Math.round(baseStats.attack * branch.attackPct * mult),
      defense: Math.round(baseStats.defense * branch.defensePct * mult),
      moveSpeed: Math.round(branch.moveSpeedFlat * mult),
      maxHp: hp,
      hp,
    };
  }

  getRageSkillMultiplier(): number {
    const branch = this.getBattleBranch();
    if (!branch) return 1;
    return this.battleState?.divine ? branch.rageSkillMultiplier + 0.25 : branch.rageSkillMultiplier;
  }

  getStatusText(heroId: string): string {
    const outside = this.getOutsideBranch(heroId);
    if (outside) {
      return `Outside Awakening: ${outside.name} · Permanent`;
    }

    const active = this.getBattleBranch();
    if (active) {
      return `Battle Awakening: ${active.name}`;
    }

    return 'Outside Awakening: 未觉醒';
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
