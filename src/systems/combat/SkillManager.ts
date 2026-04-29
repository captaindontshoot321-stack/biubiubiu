/**
 * SkillManager — 局内技能管理器
 *
 * 职责：
 * - 根据英雄职业构建技能池（专属40% + 公共60%）
 * - 升级时随机抽取3个技能供选择
 * - 追踪已选技能及其等级（重复选择升级，主动最高5级，被动无限叠加）
 * - 管理主动技能的 CD 计时和自动释放
 * - 计算被动技能的属性加成
 */

import { SKILL_DATA, type SkillRow } from '../../data/tables/skill-data';

// ── 类型定义 ──────────────────────────────────────

/** 已获得的技能实例 */
export interface AcquiredSkill {
  config: SkillRow;
  level: number;
  /** 主动技能当前 CD 剩余（ms） */
  cdRemaining: number;
  /** 覆盖显示用的总 CD（ms） */
  cooldownTotalMs?: number;
}

/** 技能池条目（用于3选1抽取） */
interface PoolEntry {
  skill: SkillRow;
  weight: number;
}

// ── 系统类 ──────────────────────────────────────

export class SkillManager {
  /** 当前英雄的技能池 */
  private pool: PoolEntry[] = [];

  /** 已获得的技能 (key = skillId) */
  private acquired: Map<string, AcquiredSkill> = new Map();

  /** 武器普攻技能注册 */
  private weaponSkills: Map<string, SkillRow> = new Map();

  /** 怒气技能注册 */
  private rageSkills: Map<string, SkillRow> = new Map();

  /** 当前装备武器绑定的普攻技能 */
  private currentWeaponSkillId: string | null = null;

  /**
   * 初始化技能池
   * @param heroId 当前英雄 ID（用于筛选专属技能）
   */
  init(heroId: string, weaponId: string | null = null): void {
    this.acquired.clear();
    this.pool = [];
    this.weaponSkills.clear();
    this.rageSkills.clear();
    this.currentWeaponSkillId = null;

    const exclusive: SkillRow[] = [];
    const common: SkillRow[] = [];
    let currentWeaponSkill: SkillRow | null = null;

    for (const skill of Object.values(SKILL_DATA)) {
      if (skill.poolType === 'exclusive') {
        if (skill.boundHeroId === heroId) {
          exclusive.push(skill);
        }
      } else if (skill.poolType === 'common') {
        common.push(skill);
      } else if (skill.poolType === 'weapon' && skill.boundWeaponId) {
        this.weaponSkills.set(skill.boundWeaponId, skill);
        if (weaponId && skill.boundWeaponId === weaponId) {
          currentWeaponSkill = skill;
          this.currentWeaponSkillId = skill.id;
        }
      } else if (skill.poolType === 'rage' && skill.boundHeroId) {
        this.rageSkills.set(skill.boundHeroId, skill);
      }
    }

    const weaponWeight = currentWeaponSkill ? 15 : 0;
    const sharedWeight = 100 - weaponWeight;
    const exclusiveWeight = exclusive.length > 0 ? (sharedWeight * 0.4) / exclusive.length : 0;
    const commonWeight = common.length > 0 ? (sharedWeight * 0.6) / common.length : 0;

    for (const skill of exclusive) {
      this.pool.push({ skill, weight: exclusiveWeight });
    }
    for (const skill of common) {
      this.pool.push({ skill, weight: commonWeight });
    }
    if (currentWeaponSkill) {
      this.pool.push({ skill: currentWeaponSkill, weight: weaponWeight });
      this.acquired.set(currentWeaponSkill.id, {
        config: currentWeaponSkill,
        level: 1,
        cdRemaining: 0,
      });
    }
  }

  /**
   * 抽取3个候选技能供3选1
   * 
   * 规则：
   * - 已满级的主动技能不会出现
   * - 如果候选不足3个，有几个给几个
   * - 已拥有的技能可以再出现（选中则升级）
   */
  drawCandidates(count: number = 3): SkillRow[] {
    // 过滤已满级的
    const available = this.pool.filter(entry => {
      const existing = this.acquired.get(entry.skill.id);
      if (existing && entry.skill.maxLevel > 0 && existing.level >= entry.skill.maxLevel) {
        return false; // 主动技能已满级
      }
      return true;
    });

    if (available.length === 0) return [];

    // 加权随机不重复抽取
    const candidates: SkillRow[] = [];
    const used = new Set<string>();

    for (let i = 0; i < count && used.size < available.length; i++) {
      const totalWeight = available
        .filter(e => !used.has(e.skill.id))
        .reduce((sum, e) => sum + e.weight, 0);

      let roll = Math.random() * totalWeight;
      for (const entry of available) {
        if (used.has(entry.skill.id)) continue;
        roll -= entry.weight;
        if (roll <= 0) {
          candidates.push(entry.skill);
          used.add(entry.skill.id);
          break;
        }
      }
    }

    return candidates;
  }

  /**
   * 选择一个技能（获得或升级）
   */
  selectSkill(skillId: string): AcquiredSkill | null {
    const config = SKILL_DATA[skillId];
    if (!config) return null;

    const existing = this.acquired.get(skillId);
    if (existing) {
      // 升级
      if (config.maxLevel > 0 && existing.level >= config.maxLevel) {
        return existing; // 已满级
      }
      existing.level++;
      return existing;
    } else {
      // 新获得
      const skill: AcquiredSkill = {
        config,
        level: 1,
        cdRemaining: 0,
      };
      this.acquired.set(skillId, skill);
      return skill;
    }
  }

  /**
   * 获取已拥有的技能列表
   */
  getAcquiredSkills(): AcquiredSkill[] {
    return Array.from(this.acquired.values());
  }

  getAcquiredSkill(skillId: string): AcquiredSkill | null {
    return this.acquired.get(skillId) || null;
  }

  getCurrentWeaponSkillId(): string | null {
    return this.currentWeaponSkillId;
  }

  getSkill(skillId: string): SkillRow | null {
    return SKILL_DATA[skillId] || null;
  }

  getWeaponSkill(weaponId: string): SkillRow | null {
    return this.weaponSkills.get(weaponId) || null;
  }

  getRageSkill(heroId: string): SkillRow | null {
    return this.rageSkills.get(heroId) || null;
  }

  /**
   * 每帧更新主动技能 CD 并返回需要释放的技能列表
   */
  update(delta: number): AcquiredSkill[] {
    const readyToFire: AcquiredSkill[] = [];

    for (const skill of this.acquired.values()) {
      if (skill.config.skillType !== 'active' || skill.config.triggerType !== 'auto_cd') continue;

      skill.cdRemaining -= delta;
      if (skill.cdRemaining <= 0) {
        skill.cdRemaining = skill.config.cooldown * 1000; // 秒 → ms
        readyToFire.push(skill);
      }
    }

    return readyToFire;
  }

  /**
   * 计算某个技能在当前等级的效果值
   */
  getEffectValue(skill: AcquiredSkill): number {
    return skill.config.effectValue + skill.config.effectScaling * (skill.level - 1);
  }

  /**
   * 获取所有被动 buff 的属性加成汇总
   * @returns { attackPct, defensePct, hpPct, skillDmgPct, critPct }
   */
  getPassiveBuffs(): {
    attackPct: number;
    defensePct: number;
    hpPct: number;
    skillDmgPct: number;
    critPct: number;
    healOnKillPct: number;
  } {
    const result = {
      attackPct: 0,
      defensePct: 0,
      hpPct: 0,
      skillDmgPct: 0,
      critPct: 0,
      healOnKillPct: 0,
    };

    for (const skill of this.acquired.values()) {
      if (skill.config.skillType !== 'passive') continue;

      const value = this.getEffectValue(skill);

      switch (skill.config.id) {
        case 'skill_power_aura':
          result.attackPct += value;
          break;
        case 'skill_guardian_will':
          result.defensePct += value;
          break;
        case 'skill_life_spring':
          result.hpPct += value;
          break;
        case 'skill_mana_resonance':
          result.skillDmgPct += value;
          break;
        case 'skill_lethal_precision':
          result.critPct += value;
          break;
        case 'skill_blood_instinct':
          result.healOnKillPct += value;
          break;
      }
    }

    return result;
  }
}
