/**
 * 7T King — Phaser 游戏启动入口
 *
 * 创建 Phaser.Game 实例，注册所有 Scene。
 * 这是整个应用的唯一入口点，被 index.html 引用。
 */

import { AUTO, Game, Scale } from 'phaser';
import type { Types } from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  GRAVITY_Y,
  PIXEL_ART,
  COLORS,
} from './config';
import { BootScene } from '../scenes/BootScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { CampScene } from '../scenes/CampScene';
import { MercenaryCampScene } from '../scenes/MercenaryCampScene';
import { BattleScene } from '../scenes/BattleScene';

/** Phaser 游戏配置 */
const gameConfig: Types.Core.GameConfig = {
  type: AUTO,
  parent: 'game-container',

  // 设计分辨率
  width: GAME_WIDTH,
  height: GAME_HEIGHT,

  // 缩放模式：适配屏幕，保持比例
  scale: {
    mode: Scale.FIT,
    autoCenter: Scale.CENTER_BOTH,
  },

  // 物理引擎
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: GRAVITY_Y },
      // demo 版本关闭物理调试线框，避免碰撞盒盖住实际界面
      debug: false,
    },
  },

  // 渲染
  backgroundColor: COLORS.BG_DARK,
  pixelArt: PIXEL_ART,
  roundPixels: true,

  // 场景列表（按加载顺序注册，第一个自动启动）
  scene: [
    BootScene,
    PreloadScene,
    CampScene,
    MercenaryCampScene,
    BattleScene,
  ],

  // 输入
  input: {
    activePointers: 2, // 支持双指（摇杆+按钮）
  },
};

/** 游戏实例（全局单例） */
const game = new Game(gameConfig);

export default game;
