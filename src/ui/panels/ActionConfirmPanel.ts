import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';

const ACTION_CONFIRM_PANEL_DEPTH = 760;

export interface ActionConfirmSectionView {
  title: string;
  body: string;
  accent?: number;
}

export interface ActionConfirmPanelOptions {
  title: string;
  subtitle: string;
  badgeText?: string;
  accent: number;
  cancelLabel?: string;
  confirmLabel: string;
  confirmColor: number;
  confirmEnabled?: boolean;
  confirmHint?: string;
  sections: ActionConfirmSectionView[];
  onConfirm: () => void;
  onClose?: () => void;
}

export class ActionConfirmPanel {
  private scene: Scene;
  private root: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(ACTION_CONFIRM_PANEL_DEPTH).setVisible(false).setScrollFactor(0);
  }

  show(options: ActionConfirmPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const confirmEnabled = options.confirmEnabled !== false;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root.removeAll(true);
    this.root.setDepth(ACTION_CONFIRM_PANEL_DEPTH).setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8)
      .setScrollFactor(0)
      .setInteractive();
    this.root.add(bg);

    const panelX = width / 2;
    const panelY = height / 2;
    const panelW = Math.min(width - scaleUi(56), scaleUi(620));
    const panelH = Math.min(height - scaleUi(180), scaleUi(760));
    const panelTop = panelY - panelH / 2;

    this.root.add(this.scene.add.rectangle(panelX, panelY, panelW, panelH, 0x131c2d, 0.985)
      .setScrollFactor(0)
      .setStrokeStyle(scaleUi(2), options.accent, 0.95));

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(42), options.title, {
      fontSize: fs(26), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0));

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(78), options.subtitle, {
      fontSize: bodyFs(13), color: '#a7bad9', fontFamily: 'Arial', align: 'center', wordWrap: { width: panelW - scaleUi(96) },
    }).setOrigin(0.5).setScrollFactor(0));

    if (options.badgeText) {
      this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(114), options.badgeText, {
        fontSize: fs(11), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: `#${options.accent.toString(16).padStart(6, '0')}`,
        padding: { x: scaleUi(10), y: scaleUi(5) },
      }).setOrigin(0.5).setScrollFactor(0));
    }

    const closeBtn = this.scene.add.text(panelX + panelW / 2 - scaleUi(34), panelTop + scaleUi(34), '×', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(closeBtn);

    options.sections.forEach((section, index) => {
      const cardY = panelTop + scaleUi(196) + index * scaleUi(146);
      const accent = section.accent ?? options.accent;
      this.root.add(this.scene.add.rectangle(panelX, cardY, panelW - scaleUi(42), scaleUi(124), 0x1a2438, 0.96)
        .setScrollFactor(0)
        .setStrokeStyle(scaleUi(2), accent, 0.9));
      this.root.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(32), cardY - scaleUi(42), section.title, {
        fontSize: fs(17), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setScrollFactor(0));
      this.root.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(32), cardY - scaleUi(10), section.body, {
        fontSize: bodyFs(13), color: '#dbe6f7', fontFamily: 'Arial', lineSpacing: scaleUi(6),
        wordWrap: { width: panelW - scaleUi(72) },
      }).setScrollFactor(0));
    });

    if (options.confirmHint) {
      this.root.add(this.scene.add.text(panelX, panelTop + panelH - scaleUi(106), options.confirmHint, {
        fontSize: bodyFs(12), color: confirmEnabled ? '#97accd' : '#ffb0bb', fontFamily: 'Arial',
        align: 'center', wordWrap: { width: panelW - scaleUi(84) },
      }).setOrigin(0.5).setScrollFactor(0));
    }

    const cancelBtn = this.scene.add.text(panelX - scaleUi(88), panelTop + panelH - scaleUi(54), options.cancelLabel || 'Cancel', {
      fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#46566c', padding: { x: scaleUi(16), y: scaleUi(9) },
    }).setOrigin(0.5).setScrollFactor(0).setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(cancelBtn);

    const confirmBtn = this.scene.add.text(panelX + scaleUi(88), panelTop + panelH - scaleUi(54), options.confirmLabel, {
      fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: `#${options.confirmColor.toString(16).padStart(6, '0')}`,
      padding: { x: scaleUi(16), y: scaleUi(9) },
    }).setOrigin(0.5).setScrollFactor(0).setAlpha(confirmEnabled ? 1 : 0.42);
    if (confirmEnabled) {
      confirmBtn.setInteractive({ useHandCursor: true });
      confirmBtn.on('pointerdown', () => {
        this.hide();
        options.onConfirm();
      });
    }
    this.root.add(confirmBtn);
  }

  hide(): void {
    this.root.setVisible(false);
    this.root.removeAll(true);
  }

  destroy(): void {
    this.hide();
    this.root.destroy();
  }
}