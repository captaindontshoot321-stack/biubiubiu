/**
 * MercenaryHUD — 战斗中佣兵状态面板
 *
 * 显示在屏幕右侧中部，3 个驻扎佣兵的：
 * - 头像（彩色圆形 + 首字）
 * - CD 倒计时（冷却中灰色遮罩 + 剩余秒数）
 * - 就绪状态（边框发光）
 * - 登场时闪烁高亮
 */

import { Scene, GameObjects } from 'phaser';
import { GAME_WIDTH, scaleUi, scaleX, scaleY, uiFontPx } from '../../core/config';
import type { DeploySlot } from '../../systems/mercenary/MercenarySystem';
import type { MercenaryRow } from '../../data/tables/mercenary-data';
import { fitImageInBox, getLoadedCharFrameTextureKey } from '../../utils/ab-resources';

const SLOT_SIZE = scaleUi(76);
const SLOT_GAP = scaleUi(14);
const PANEL_X = GAME_WIDTH - SLOT_SIZE - scaleX(24);
const PANEL_START_Y = scaleY(220);

export class MercenaryHUD {
  private scene: Scene;
  private container!: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(200).setScrollFactor(0);
  }

  /**
   * 刷新佣兵面板
   * @param slots 驻扎槽位列表
   * @param getConfig 获取佣兵配置的函数
   */
  update(
    slots: readonly DeploySlot[],
    getConfig: (mercId: string) => MercenaryRow | undefined,
  ): void {
    const fs = uiFontPx;

    this.container.removeAll(true);

    // 标题
    const title = this.scene.add.text(PANEL_X + SLOT_SIZE / 2, PANEL_START_Y - 20, 'Mercs', {
      fontSize: fs(16), color: '#aeb9cc', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0);
    this.container.add(title);

    slots.forEach((slot, i) => {
      const y = PANEL_START_Y + i * (SLOT_SIZE + SLOT_GAP);
      const x = PANEL_X;

      if (!slot.mercId) {
        // 空槽
        const emptyBg = this.scene.add.graphics();
        emptyBg.lineStyle(1, 0x444444, 0.5);
        emptyBg.strokeRoundedRect(x, y, SLOT_SIZE, SLOT_SIZE, 8);
        emptyBg.fillStyle(0x222222, 0.4);
        emptyBg.fillRoundedRect(x, y, SLOT_SIZE, SLOT_SIZE, 8);
        this.container.add(emptyBg);

        const emptyText = this.scene.add.text(x + SLOT_SIZE / 2, y + SLOT_SIZE / 2, '—', {
          fontSize: fs(26), color: '#666666', fontFamily: 'Arial',
        }).setOrigin(0.5);
        this.container.add(emptyText);
        return;
      }

      const config = getConfig(slot.mercId);
      if (!config) return;

      const isReady = slot.cdRemaining <= 0;
      const color = parseInt(config.color, 16) || 0x44ddaa;

      // 背景
      const bg = this.scene.add.graphics();
      bg.fillStyle(0x1a1a2e, 0.9);
      bg.fillRoundedRect(x, y, SLOT_SIZE, SLOT_SIZE, 8);

      // 就绪时边框高亮
      if (isReady) {
        bg.lineStyle(2, 0x44ff44, 0.9);
      } else {
        bg.lineStyle(1, 0x555555, 0.5);
      }
      bg.strokeRoundedRect(x, y, SLOT_SIZE, SLOT_SIZE, 8);
      this.container.add(bg);

      // 头像
      const icon = this.scene.add.graphics();
      icon.fillStyle(color, isReady ? 0.9 : 0.3);
      icon.fillCircle(x + SLOT_SIZE / 2, y + SLOT_SIZE / 2, SLOT_SIZE / 2 - 8);
      this.container.add(icon);

      const textureKey = getLoadedCharFrameTextureKey(this.scene, config.charResourceId);
      if (textureKey) {
        const iconImage = this.scene.add.image(x + SLOT_SIZE / 2, y + SLOT_SIZE / 2, textureKey)
          .setOrigin(0.5)
          .setAlpha(isReady ? 1 : 0.45);
        fitImageInBox(iconImage, SLOT_SIZE - 16, SLOT_SIZE - 16);
        this.container.add(iconImage);
      } else {
        const initial = config.name.charAt(0);
        const nameText = this.scene.add.text(x + SLOT_SIZE / 2, y + SLOT_SIZE / 2, initial, {
          fontSize: fs(22), color: isReady ? '#ffffff' : '#666666', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5);
        this.container.add(nameText);
      }

      // CD 倒计时
      if (!isReady) {
        // 灰色遮罩
        const cdOverlay = this.scene.add.graphics();
        const cdPct = Math.min(1, slot.cdRemaining / (config.baseCd * 1000));
        cdOverlay.fillStyle(0x000000, 0.5);
        cdOverlay.fillRoundedRect(x, y, SLOT_SIZE, SLOT_SIZE * cdPct, 6);
        this.container.add(cdOverlay);

        // 倒计时数字
        const cdSec = Math.ceil(slot.cdRemaining / 1000);
        const cdText = this.scene.add.text(x + SLOT_SIZE / 2, y + SLOT_SIZE / 2, `${cdSec}s`, {
          fontSize: fs(18), color: '#ffb0b0', fontFamily: 'Arial', fontStyle: 'bold',
          stroke: '#111111', strokeThickness: scaleUi(5),
        }).setOrigin(0.5);
        this.container.add(cdText);
      }

      // 异常类型标签（底部）
      const abnormalLabel = this.getAbnormalLabel(config.grantAbnormal);
      const abText = this.scene.add.text(x + SLOT_SIZE / 2, y + SLOT_SIZE - 3, abnormalLabel, {
        fontSize: fs(13), color: isReady ? '#dcf7e8' : '#d9e2f2', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: isReady ? '#123820cc' : '#00000088', padding: { x: 5, y: 2 },
        stroke: '#000000', strokeThickness: scaleUi(3),
      }).setOrigin(0.5, 1);
      this.container.add(abText);
    });
  }

  /** 佣兵登场闪烁 */
  flashEnter(slotIndex: number): void {
    const y = PANEL_START_Y + slotIndex * (SLOT_SIZE + SLOT_GAP);
    const flash = this.scene.add.graphics().setDepth(201).setScrollFactor(0);
    flash.fillStyle(0xffdd00, 0.5);
    flash.fillRoundedRect(PANEL_X, y, SLOT_SIZE, SLOT_SIZE, 8);

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      repeat: 1,
      yoyo: true,
      onComplete: () => flash.destroy(),
    });
  }

  private getAbnormalLabel(type: string): string {
    switch (type) {
      case 'float': return '浮空';
      case 'knockback': return '击退';
      case 'knockdown': return '倒地';
      default: return type;
    }
  }

  destroy(): void {
    this.container.destroy(true);
  }
}
