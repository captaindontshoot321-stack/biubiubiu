/**
 * BondSystem — 羁绊系统（基础版）
 *
 * 当前职责：
 * - 读取 Bond 配表
 * - 检测指定英雄当前可激活的羁绊
 * - 将羁绊百分比转换为当前数值系统可用的加成
 */

import type { BaseStats } from '../../types';
import { BOND_DATA, type BondRow } from '../../data/tables/bond-data';
import type { MercenarySystem } from '../mercenary/MercenarySystem';

export interface ActiveBondView {
  id: string;
  name: string;
  description: string;
  active: boolean;
}

export class BondSystem {
  private readonly configs: BondRow[] = Object.values(BOND_DATA);

  getHeroBonds(heroId: string): BondRow[] {
    return this.configs.filter(bond => bond.heroId === heroId);
  }

  isBondActive(
    bond: BondRow,
    mercenarySystem: MercenarySystem,
    isConditionMet: (condition: string) => boolean,
  ): boolean {
    if (!isConditionMet(bond.unlockCondition)) {
      return false;
    }

    const mercIds = bond.requiredMercIds || [];
    const stars = bond.requiredStars || [];
    const owned = new Map(mercenarySystem.getOwnedMercenaries().map(entry => [entry.mercId, entry.star]));

    for (let i = 0; i < mercIds.length; i++) {
      const mercId = mercIds[i];
      const needStar = stars[i] ?? 1;
      const ownedStar = owned.get(mercId) ?? 0;
      if (ownedStar < needStar) {
        return false;
      }
    }

    return true;
  }

  getActiveBonds(
    heroId: string,
    mercenarySystem: MercenarySystem,
    isConditionMet: (condition: string) => boolean,
  ): ActiveBondView[] {
    return this.getHeroBonds(heroId).map(bond => ({
      id: bond.id,
      name: bond.name,
      description: bond.description,
      active: this.isBondActive(bond, mercenarySystem, isConditionMet),
    }));
  }

  getHeroBondBonus(
    heroId: string,
    baseStats: BaseStats,
    mercenarySystem: MercenarySystem,
    isConditionMet: (condition: string) => boolean,
  ): Partial<BaseStats> {
    let attackPct = 0;
    let hpPct = 0;
    let defensePct = 0;

    for (const bond of this.getHeroBonds(heroId)) {
      if (!this.isBondActive(bond, mercenarySystem, isConditionMet)) {
        continue;
      }

      attackPct += bond.attackPct || 0;
      hpPct += bond.hpPct || 0;
      defensePct += bond.defensePct || 0;
    }

    const hpBonus = Math.round(baseStats.maxHp * hpPct);

    return {
      attack: Math.round(baseStats.attack * attackPct),
      maxHp: hpBonus,
      hp: hpBonus,
      defense: Math.round(baseStats.defense * defensePct),
    };
  }
}
