import { TASK_ACHIEVEMENT_DATA, type TaskAchievementRow } from '../../data/tables/task-achievement-data';
import { TASK_MAIN_DATA, type TaskMainRow } from '../../data/tables/task-main-data';
import type { ItemSystem } from '../item/ItemSystem';

type TaskRow = TaskMainRow | TaskAchievementRow;

export interface TaskRewardNotice {
  taskId: string;
  taskName: string;
  rewardSummary: string[];
}

export interface TaskSystemSnapshot {
  progressByBehavior: Record<string, number>;
  completedMain: string[];
  completedAchievement: string[];
}

function taskCompleted(taskId: string, completed: Set<string>): boolean {
  return completed.has(taskId);
}

export class TaskSystem {
  private itemSystem: ItemSystem | null = null;
  private readonly progressByBehavior = new Map<string, number>();
  private readonly completedMain = new Set<string>();
  private readonly completedAchievement = new Set<string>();
  private readonly notices: TaskRewardNotice[] = [];
  private onChange: (() => void) | null = null;

  bindItemSystem(itemSystem: ItemSystem): void {
    this.itemSystem = itemSystem;
    this.itemSystem.ensureInitialized();
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  getCurrentMainTask(): TaskMainRow | null {
    const tasks = Object.values(TASK_MAIN_DATA);
    for (const task of tasks) {
      if (taskCompleted(task.id, this.completedMain)) continue;
      if (task.taskPost && !taskCompleted(task.taskPost, this.completedMain)) continue;
      return task;
    }
    return null;
  }

  getMainTasks(): TaskMainRow[] {
    return Object.values(TASK_MAIN_DATA);
  }

  getAchievementTasks(category?: string): TaskAchievementRow[] {
    return Object.values(TASK_ACHIEVEMENT_DATA).filter((task) => !category || task.category === category);
  }

  isMainTaskCompleted(taskId: string): boolean {
    return this.completedMain.has(taskId);
  }

  isAchievementCompleted(taskId: string): boolean {
    return this.completedAchievement.has(taskId);
  }

  getAchievementCategories(): string[] {
    return Array.from(new Set(Object.values(TASK_ACHIEVEMENT_DATA).map((task) => task.category)));
  }

  getProgress(behaviorType: string): number {
    return this.progressByBehavior.get(behaviorType) || 0;
  }

  recordProgress(behaviorType: string, amount: number = 1): void {
    const next = this.getProgress(behaviorType) + Math.max(0, amount);
    this.progressByBehavior.set(behaviorType, next);
    const changed = this.checkTasks();
    if (changed || amount > 0) {
      this.notifyChanged();
    }
  }

  setProgressMetric(behaviorType: string, value: number): void {
    const next = Math.max(this.getProgress(behaviorType), value);
    const previous = this.getProgress(behaviorType);
    this.progressByBehavior.set(behaviorType, next);
    const changed = this.checkTasks();
    if (changed || next !== previous) {
      this.notifyChanged();
    }
  }

  consumeNotices(): TaskRewardNotice[] {
    return this.notices.splice(0, this.notices.length);
  }

  exportState(): TaskSystemSnapshot {
    return {
      progressByBehavior: Object.fromEntries(this.progressByBehavior.entries()),
      completedMain: Array.from(this.completedMain),
      completedAchievement: Array.from(this.completedAchievement),
    };
  }

  importState(snapshot: TaskSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    this.progressByBehavior.clear();
    this.completedMain.clear();
    this.completedAchievement.clear();
    this.notices.length = 0;

    for (const [behaviorType, value] of Object.entries(snapshot.progressByBehavior || {})) {
      this.progressByBehavior.set(behaviorType, Math.max(0, Math.floor(value)));
    }

    for (const taskId of snapshot.completedMain || []) {
      if (TASK_MAIN_DATA[taskId]) {
        this.completedMain.add(taskId);
      }
    }

    for (const taskId of snapshot.completedAchievement || []) {
      if (TASK_ACHIEVEMENT_DATA[taskId]) {
        this.completedAchievement.add(taskId);
      }
    }
  }

  private checkTasks(): boolean {
    let changed = false;
    for (const task of Object.values(TASK_MAIN_DATA)) {
      changed = this.tryCompleteTask(task, this.completedMain) || changed;
    }
    for (const task of Object.values(TASK_ACHIEVEMENT_DATA)) {
      changed = this.tryCompleteTask(task, this.completedAchievement) || changed;
    }
    return changed;
  }

  private tryCompleteTask(task: TaskRow, completed: Set<string>): boolean {
    if (completed.has(task.id)) return false;
    if (task.taskPost && !completed.has(task.taskPost)) return false;
    if (this.getProgress(task.behaviorType) < task.targetCount) return false;

    completed.add(task.id);
    const rewardItemIds = task.rewardItemIds ?? [];
    const rewardAmounts = task.rewardAmounts ?? [];
    const rewards = this.itemSystem?.grantItems(rewardItemIds.map((itemId, index) => ({
      itemId,
      amount: rewardAmounts[index] ?? rewardAmounts[0] ?? 1,
    }))) || [];

    this.notices.push({
      taskId: task.id,
      taskName: task.name,
      rewardSummary: rewards.map((reward) => `${reward.name} x${reward.amount}`),
    });
    return true;
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}