import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';

export interface BackpackPanelOptions {
  equipmentSummary: string;
  gemSummary: string;
  itemSummary: string;
  onOpenEquipment: () => void;
  onOpenGems: () => void;
  onOpenItems: () => void;
  onClose?: () => void;
}

interface BackpackEntryView {
  title: string;
  summary: string;
  color: number;
  actionLabel: string;
  onClick: () => void;
}

export class BackpackPanel {
  private scene: Scene;
  private root: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(525).setVisible(false);
  }

  show(options: BackpackPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root.removeAll(true);
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.78).setInteractive();
    this.root.add(bg);

    const panelX = width / 2;
    const panelY = height / 2;
    const panelW = Math.min(width - scaleUi(56), scaleUi(660));
    const panelH = Math.min(height - scaleUi(220), scaleUi(760));
    const panelTop = panelY - panelH / 2;

    const panel = this.scene.add.rectangle(panelX, panelY, panelW, panelH, 0x131c2d, 0.98)
      .setStrokeStyle(scaleUi(2), 0x6a88b2, 0.9);
    this.root.add(panel);

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(34), 'Backpack Hub', {
      fontSize: fs(26), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(66), '将装备、宝石、道具分成二级入口，避免底栏堆叠。', {
      fontSize: bodyFs(13), color: '#9fb3d3', fontFamily: 'Arial',
    }).setOrigin(0.5));

    const closeBtn = this.scene.add.text(panelX + panelW / 2 - scaleUi(34), panelTop + scaleUi(34), '×', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(closeBtn);

    const entries: BackpackEntryView[] = [
      {
        title: '装备管理',
        summary: options.equipmentSummary,
        color: 0x2f698d,
        actionLabel: '打开装备',
        onClick: options.onOpenEquipment,
      },
      {
        title: '宝石管理',
        summary: options.gemSummary,
        color: 0x6b57d8,
        actionLabel: '打开宝石',
        onClick: options.onOpenGems,
      },
      {
        title: '道具管理',
        summary: options.itemSummary,
        color: 0x6a7f39,
        actionLabel: '查看道具',
        onClick: options.onOpenItems,
      },
    ];

    entries.forEach((entry, index) => {
      const cardY = panelTop + scaleUi(158) + index * scaleUi(178);
      const card = this.scene.add.rectangle(panelX, cardY, panelW - scaleUi(42), scaleUi(150), 0x1a2438, 0.96)
        .setStrokeStyle(scaleUi(2), entry.color, 0.92);
      this.root.add(card);

      this.root.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(34), cardY - scaleUi(50), entry.title, {
        fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }));

      this.root.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(34), cardY - scaleUi(16), entry.summary, {
        fontSize: bodyFs(13), color: '#dbe6f7', fontFamily: 'Arial', lineSpacing: scaleUi(6),
        wordWrap: { width: panelW - scaleUi(190) },
      }));

      const actionBtn = this.scene.add.text(panelX + panelW / 2 - scaleUi(86), cardY, entry.actionLabel, {
        fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: `#${entry.color.toString(16).padStart(6, '0')}`,
        padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      actionBtn.on('pointerdown', () => {
        this.hide();
        entry.onClick();
      });
      this.root.add(actionBtn);
    });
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