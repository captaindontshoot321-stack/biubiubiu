/**
 * DungeonSystem — 副本进度管理
 *
 * 职责：
 * - 管理副本进度 (0→1)
 * - 击杀怪物推进进度
 * - 到达里程碑时触发精英/BOSS 事件
 * - 判断通关
 * - 记录通关统计（时间/击杀/评价）
 */

import { MILESTONE_DATA, type MilestoneRow } from '../../data/tables/milestone-data';
import { CHAPTER_DATA, type ChapterRow } from '../../data/tables/chapter-data';
import { DIFFICULTY_DATA, type DifficultyRow } from '../../data/tables/difficulty-data';
import { DUNGEON_CLEAR_REWARD_DATA, type DungeonClearRewardRow } from '../../data/tables/dungeon-clear-reward-data';
import { MONSTER_DATA } from '../../data/tables/monster-data';
import { EventBus, GameEvents } from '../../core/event-bus';

/** 里程碑触发事件（传给 BattleScene） */
export interface MilestoneEvent {
  milestone: MilestoneRow;
  /** 要生成的 BOSS/精英怪物 ID */
  spawnMonsterId: string;
}

/** 通关统计 */
export interface ClearResult {
  chapterId: string;
  difficultyId: string;
  elapsed: number;
  kills: number;
  hpPercent: number;
  rating: 'S' | 'A' | 'B' | 'C';
}

export class DungeonSystem {
  private chapterConfigs: Record<string, ChapterRow>;
  private difficultyConfigs: Record<string, DifficultyRow>;
  private milestones: MilestoneRow[];
  private clearRewards = new Map<string, DungeonClearRewardRow>();

  /** 当前副本 */
  private currentChapterId: string = '';
  private currentDifficultyId: string = '';

  /** 进度 0 → 1 */
  private progress: number = 0;

  /** 已触发的里程碑 */
  private triggeredMilestones: Set<string> = new Set();

  /** 是否已通关 */
  private cleared: boolean = false;

  /** BOSS 存活追踪（final_boss 击杀后才算通关） */
  private finalBossAlive: boolean = false;

  constructor() {
    this.chapterConfigs = CHAPTER_DATA;
    this.difficultyConfigs = DIFFICULTY_DATA;
    // 按进度排序
    this.milestones = Object.values(MILESTONE_DATA).sort(
      (a, b) => a.progress - b.progress,
    );
    for (const row of Object.values(DUNGEON_CLEAR_REWARD_DATA)) {
      this.clearRewards.set(`${row.chapterId}:${row.difficultyId}`, row);
    }
  }

  // ── 配置查询 ─────────────────────────────────────

  getAllChapters(): ChapterRow[] {
    return Object.values(this.chapterConfigs);
  }

  getChapter(id: string): ChapterRow | undefined {
    return this.chapterConfigs[id];
  }

  getAllDifficulties(): DifficultyRow[] {
    return Object.values(this.difficultyConfigs);
  }

  getDifficulty(id: string): DifficultyRow | undefined {
    return this.difficultyConfigs[id];
  }

  getMilestones(): MilestoneRow[] {
    return [...this.milestones];
  }

  getClearRewardConfig(chapterId: string, difficultyId: string): DungeonClearRewardRow | undefined {
    return this.clearRewards.get(`${chapterId}:${difficultyId}`);
  }

  /** 获取当前难度的数值倍率 */
  getStatMultiplier(): number {
    const diff = this.difficultyConfigs[this.currentDifficultyId];
    return diff ? diff.statMultiplier : 1;
  }

  // ── 副本初始化 ───────────────────────────────────

  /** 开始副本 */
  startDungeon(chapterId: string, difficultyId: string): void {
    this.currentChapterId = chapterId;
    this.currentDifficultyId = difficultyId;
    this.progress = 0;
    this.triggeredMilestones.clear();
    this.cleared = false;
    this.finalBossAlive = false;
  }

  // ── 进度管理 ─────────────────────────────────────

  /**
   * 增加进度（击杀怪物时调用）
   * @param value 怪物的 progressValue（从 MonsterRow 获取）
   * @returns 本次触发的里程碑事件列表
   */
  addProgress(value: number): MilestoneEvent[] {
    if (this.cleared) return [];

    this.progress = Math.min(1, this.progress + value);
    const events: MilestoneEvent[] = [];

    // 检查里程碑
    for (const ms of this.milestones) {
      if (this.triggeredMilestones.has(ms.id)) continue;
      if (this.progress >= ms.progress) {
        this.triggeredMilestones.add(ms.id);

        if (ms.eventType === 'final_boss') {
          this.finalBossAlive = true;
        }

        events.push({
          milestone: ms,
          spawnMonsterId: ms.spawnMonsterId,
        });

        EventBus.emit(GameEvents.DUNGEON_BOSS_SPAWN, {
          milestoneId: ms.id,
          monsterId: ms.spawnMonsterId,
          progress: ms.progress,
        });
      }
    }

    EventBus.emit(GameEvents.DUNGEON_PROGRESS, { progress: this.progress });

    return events;
  }

  /** BOSS 被击杀时调用 */
  onBossKilled(monsterId: string): void {
    const monster = MONSTER_DATA[monsterId];
    if (monster && monster.type === 'boss_final') {
      this.finalBossAlive = false;
      // 最终 BOSS 击杀 = 通关
      this.cleared = true;
      EventBus.emit(GameEvents.DUNGEON_CLEAR, {
        chapterId: this.currentChapterId,
        difficultyId: this.currentDifficultyId,
      });
    }
  }

  /** 获取当前进度 (0~1) */
  getProgress(): number {
    return this.progress;
  }

  /** 是否已通关 */
  isCleared(): boolean {
    return this.cleared;
  }

  /** BOSS 是否存活 */
  isFinalBossAlive(): boolean {
    return this.finalBossAlive;
  }

  // ── 通关评价 ─────────────────────────────────────

  /** 计算通关评价 */
  calculateRating(elapsed: number, kills: number, hpPercent: number): ClearResult {
    // 简化评价规则
    let rating: 'S' | 'A' | 'B' | 'C';
    const chapter = this.chapterConfigs[this.currentChapterId];
    const duration = chapter ? chapter.duration : 300;

    const timeRatio = elapsed / duration; // <1 说明提前通关
    const score = hpPercent * 40 + (1 - Math.min(1, timeRatio)) * 30 + Math.min(kills / 200, 1) * 30;

    if (score >= 85) rating = 'S';
    else if (score >= 65) rating = 'A';
    else if (score >= 40) rating = 'B';
    else rating = 'C';

    return {
      chapterId: this.currentChapterId,
      difficultyId: this.currentDifficultyId,
      elapsed,
      kills,
      hpPercent,
      rating,
    };
  }

  /** 重置 */
  reset(): void {
    this.progress = 0;
    this.triggeredMilestones.clear();
    this.cleared = false;
    this.finalBossAlive = false;
  }
}
