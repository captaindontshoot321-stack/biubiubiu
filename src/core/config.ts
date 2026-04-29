/**
 * 全局游戏配置常量
 *
 * 所有硬编码的游戏参数集中管理于此。
 * 按功能模块分区，Phase 1+ 的参数预留但标注阶段。
 */

// ── 画面 ──────────────────────────────────────────

/** 旧版基准设计分辨率（用于 UI 缩放换算） */
export const BASE_GAME_WIDTH = 750;
export const BASE_GAME_HEIGHT = 1334;

/** 设计分辨率（竖屏，1320 x 2868） */
export const GAME_WIDTH = 1320;
export const GAME_HEIGHT = 2868;

export const UI_SCALE_X = GAME_WIDTH / BASE_GAME_WIDTH;
export const UI_SCALE_Y = GAME_HEIGHT / BASE_GAME_HEIGHT;
export const UI_SCALE = Math.min(UI_SCALE_X, UI_SCALE_Y);

export function scaleX(value: number): number {
  return Math.round(value * UI_SCALE_X);
}

export function scaleY(value: number): number {
  return Math.round(value * UI_SCALE_Y);
}

export function scaleUi(value: number): number {
  return Math.round(value * UI_SCALE);
}

export function uiFontPx(value: number): string {
  return `${Math.max(20, scaleUi(value))}px`;
}

export function uiBodyFontPx(value: number): string {
  return `${Math.max(24, scaleUi(value))}px`;
}

/** 像素缩放（Phaser pixelArt 模式） */
export const PIXEL_ART = false;

// ── 物理 ──────────────────────────────────────────

/** Arcade Physics 全局重力（0 = 俯视角无重力） */
export const GRAVITY_Y = 0;

/** 物理刷新率 */
export const PHYSICS_FPS = 60;

// ── 战斗（Phase 1 使用） ─────────────────────────

/** 单局最大时长（秒） */
export const BATTLE_MAX_DURATION = 600; // 10 分钟

/** 同屏怪物数上限 */
export const MAX_ENEMIES_ON_SCREEN = 80;

/** 战斗世界统一缩放倍率 */
export const BATTLE_WORLD_SCALE = 2;

export function scaleBattle(value: number): number {
  return Math.round(value * BATTLE_WORLD_SCALE);
}

/** 经验球吸收半径 */
export const EXP_ORB_PICKUP_RADIUS = 120;

/** 怒气满值 */
export const RAGE_MAX = 100;

// ── 颜色主题 ──────────────────────────────────────

export const COLORS = {
  /** 背景深色 */
  BG_DARK: 0x1a1a2e,
  /** 文字主色 */
  TEXT_PRIMARY: 0xffffff,
  /** 文字次要色 */
  TEXT_SECONDARY: 0xaaaaaa,
  /** 生命条 */
  HP_BAR: 0xe74c3c,
  /** 经验条 */
  EXP_BAR: 0x3498db,
  /** 怒气条 */
  RAGE_BAR: 0xf39c12,
  /** 进度条 */
  PROGRESS_BAR: 0x2ecc71,
} as const;

// ── 场景 Key ──────────────────────────────────────

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  CAMP: 'CampScene',
  MERCENARY_CAMP: 'MercenaryCampScene',
  BATTLE: 'BattleScene',
} as const;
