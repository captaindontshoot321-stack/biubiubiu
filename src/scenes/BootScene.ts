/**
 * BootScene — 最小化初始化场景
 *
 * 职责：
 * 1. 设置游戏画面缩放模式
 * 2. 加载 PreloadScene 所需的最小资源（如加载进度条图片）
 * 3. 跳转到 PreloadScene
 *
 * 生命周期：create → 直接切换到 PreloadScene
 */

import { Scene } from 'phaser';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, scaleUi } from '../core/config';

export class BootScene extends Scene {
  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  create(): void {
    const titleSize = `${scaleUi(48)}px`;

    // 设置背景色
    this.cameras.main.setBackgroundColor(COLORS.BG_DARK);

    // 显示简短启动文字（临时，后续替换为 logo）
    const text = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      '7T King',
      {
        fontSize: titleSize,
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
      }
    );
    text.setOrigin(0.5);

    // 延迟一帧后跳转，确保画面渲染
    this.time.delayedCall(500, () => {
      this.scene.start(SCENE_KEYS.PRELOAD);
    });
  }
}
