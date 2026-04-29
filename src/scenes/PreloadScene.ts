/**
 * PreloadScene — 资源加载场景
 *
 * 职责：
 * 1. 加载所有游戏资源（图片/音频/数据）
 * 2. 显示加载进度条
 * 3. 加载完成后跳转到 CampScene
 *
 * 当前阶段（Phase 0）：无实际资源可加载，直接跳转。
 * Phase 1+ 时在 preload() 中添加资源加载。
 */

import { Scene } from 'phaser';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../core/config';
import { EventBus, GameEvents } from '../core/event-bus';
import { getGameState } from '../core/game-state';
import { HERO_DATA } from '../data/tables/hero-data';
import { WEAPON_DATA } from '../data/tables/weapon-data';
import { CHAPTER_DATA } from '../data/tables/chapter-data';
import { DIFFICULTY_DATA } from '../data/tables/difficulty-data';
import { preloadABResources } from '../utils/ab-resources';

export class PreloadScene extends Scene {
  constructor() {
    super({ key: SCENE_KEYS.PRELOAD });
  }

  preload(): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    // ── 进度条 UI ──
    const barWidth = scaleX(400);
    const barHeight = scaleY(30);
    const barX = (GAME_WIDTH - barWidth) / 2;
    const barY = GAME_HEIGHT / 2 + scaleY(40);

    // 进度条背景
    const bgBar = this.add.graphics();
    bgBar.fillStyle(0x333333, 1);
    bgBar.fillRect(barX, barY, barWidth, barHeight);

    // 进度条填充
    const progressBar = this.add.graphics();

    // 加载文字
    const loadingText = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 20,
      'Loading...',
      {
        fontSize: fs(24),
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
      }
    );
    loadingText.setOrigin(0.5);

    // 百分比文字
    const percentText = this.add.text(
      GAME_WIDTH / 2,
      barY + barHeight / 2,
      '0%',
      {
        fontSize: bodyFs(16),
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
      }
    );
    percentText.setOrigin(0.5);

    // 监听加载进度
    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(COLORS.PROGRESS_BAR, 1);
      progressBar.fillRect(barX, barY, barWidth * value, barHeight);
      percentText.setText(`${Math.round(value * 100)}%`);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      bgBar.destroy();
      loadingText.destroy();
      percentText.destroy();
    });

    // ══════════════════════════════════════════════
    // Phase 1+ 在此处添加资源加载：
    // this.load.image('hero_shadow_knight', 'assets/images/heroes/shadow_knight.png');
    // this.load.spritesheet(...)
    // this.load.json(...)
    // ══════════════════════════════════════════════
    this.load.image('ui-gacha-panel-bg', 'assets/ui/gacha-panel-bg.png');
    this.load.image('ui-gacha-play', 'assets/ui/gacha-play.png');
    this.load.image('ui-gacha-close', 'assets/ui/gacha-close.png');
    this.load.image('ui-gacha-next', 'assets/ui/gacha-next.png');
    this.load.image('ui-gacha-prev', 'assets/ui/gacha-prev.png');

    preloadABResources(this);
  }

  create(): void {
    const fs = uiFontPx;

    // 通知事件总线：预加载完成
    EventBus.emit(GameEvents.SCENE_READY, { scene: SCENE_KEYS.PRELOAD });

    const searchParams = new URLSearchParams(globalThis.location?.search || '');
    const gameState = getGameState();
    const autoBattle = searchParams.get('autobattle') === '1';

    const heroId = searchParams.get('hero') || gameState.campSelection.heroId;
    const weaponId = searchParams.get('weapon') || gameState.campSelection.weaponId || undefined;
    const chapterId = searchParams.get('chapter') || gameState.campSelection.chapterId;
    const difficultyId = searchParams.get('difficulty') || gameState.campSelection.difficultyId;

    const nextHeroId = HERO_DATA[heroId] ? heroId : gameState.campSelection.heroId;
    const nextWeaponId = weaponId && WEAPON_DATA[weaponId] ? weaponId : undefined;
    const nextChapterId = CHAPTER_DATA[chapterId] ? chapterId : gameState.campSelection.chapterId;
    const nextDifficultyId = DIFFICULTY_DATA[difficultyId] ? difficultyId : gameState.campSelection.difficultyId;

    // 默认走营地；开发验证时可通过 URL 参数直接进战斗。
    this.time.delayedCall(500, () => {
      if (autoBattle) {
        this.scene.start(SCENE_KEYS.BATTLE, {
          heroId: nextHeroId,
          weaponId: nextWeaponId,
          chapterId: nextChapterId,
          difficultyId: nextDifficultyId,
          mercenaryPlan: gameState.mercenarySystem.getDeployPlan(),
        });
        return;
      }

      this.scene.start(SCENE_KEYS.CAMP);
    });

    const readyText = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      'Loading...',
      {
        fontSize: fs(24),
        color: '#2ecc71',
        fontFamily: 'Arial, sans-serif',
      }
    );
    readyText.setOrigin(0.5);
  }
}
