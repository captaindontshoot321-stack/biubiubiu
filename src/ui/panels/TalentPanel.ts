import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';

export interface TalentActionView {
  id: string;
  label: string;
  color: number;
}

export interface TalentSectionView {
  id: string;
  title: string;
  summary: string;
  detail: string;
  description?: string;
  accent: number;
  isNew?: boolean;
}

export interface TalentPanelOptions {
  title: string;
  subtitle: string;
  sections: TalentSectionView[];
  actions: TalentActionView[];
  onAction: (actionId: string) => void;
  onVisibleSections?: (sectionIds: string[]) => void;
  onSectionViewed?: (sectionId: string) => void;
  onClose?: () => void;
}

export class TalentPanel {
  private scene: Scene;
  private root: GameObjects.Container;
  private detailOverlay: GameObjects.Container | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(526).setVisible(false);
  }

  show(options: TalentPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root.removeAll(true);
    this.detailOverlay?.destroy(true);
    this.detailOverlay = null;
    this.root.setVisible(true);
    options.onVisibleSections?.(options.sections.map((section) => section.id));

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8).setInteractive();
    this.root.add(bg);

    const panelX = width / 2;
    const panelY = height / 2;
    const panelW = Math.min(width - scaleUi(48), scaleUi(670));
    const panelH = Math.min(height - scaleUi(120), scaleUi(980));
    const panelTop = panelY - panelH / 2;

    const panel = this.scene.add.rectangle(panelX, panelY, panelW, panelH, 0x131c2c, 0.98)
      .setStrokeStyle(scaleUi(2), 0x5f7da8, 0.92);
    this.root.add(panel);

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(34), options.title, {
      fontSize: fs(28), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(68), options.subtitle, {
      fontSize: bodyFs(13), color: '#a7bad9', fontFamily: 'Arial', align: 'center', wordWrap: { width: panelW - scaleUi(90) },
    }).setOrigin(0.5));

    const closeBtn = this.scene.add.text(panelX + panelW / 2 - scaleUi(34), panelTop + scaleUi(34), '×', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(closeBtn);

    options.sections.forEach((section, index) => {
      const cardY = panelTop + scaleUi(174) + index * scaleUi(178);
      const card = this.scene.add.container(0, 0);
      const cardBg = this.scene.add.rectangle(panelX, cardY, panelW - scaleUi(38), scaleUi(156), 0x1a2438, 0.96)
        .setStrokeStyle(scaleUi(2), section.accent, 0.92);
      card.add(cardBg);

      const chipText = section.isNew ? 'NEW' : 'DETAIL';
      const chip = this.scene.add.text(panelX + panelW / 2 - scaleUi(34), cardY - scaleUi(56), chipText, {
        fontSize: fs(10), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: `#${section.accent.toString(16).padStart(6, '0')}`,
        padding: { x: scaleUi(7), y: scaleUi(4) },
      }).setOrigin(1, 0.5);
      card.add(chip);

      card.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(32), cardY - scaleUi(54), section.title, {
        fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }));

      card.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(32), cardY - scaleUi(18), section.summary, {
        fontSize: bodyFs(13), color: '#dde7f8', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(72) },
      }));

      const hitZone = this.scene.add.zone(panelX, cardY, panelW - scaleUi(38), scaleUi(156)).setOrigin(0.5).setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', () => {
        options.onSectionViewed?.(section.id);
        this.showDetailOverlay(section);
      });
      card.add(hitZone);

      if (section.isNew) {
        this.scene.tweens.add({
          targets: cardBg,
          alpha: { from: 0.84, to: 1 },
          duration: 620,
          yoyo: true,
          repeat: 1,
          delay: scaleUi(90) * index,
        });
      }

      this.root.add(card);
    });

    const actionY = panelTop + panelH - scaleUi(66);
    options.actions.forEach((action, index) => {
      const x = panelX + (index - (options.actions.length - 1) / 2) * scaleUi(112);
      const btn = this.scene.add.text(x, actionY, action.label, {
        fontSize: fs(12), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: `#${action.color.toString(16).padStart(6, '0')}`,
        padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        this.hide();
        options.onAction(action.id);
      });
      this.root.add(btn);
    });
  }

  hide(): void {
    this.detailOverlay?.destroy(true);
    this.detailOverlay = null;
    this.root.setVisible(false);
    this.root.removeAll(true);
  }

  destroy(): void {
    this.hide();
    this.root.destroy();
  }

  private showDetailOverlay(section: TalentSectionView): void {
    this.detailOverlay?.destroy(true);

    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const centerX = width / 2;
    const centerY = height / 2;
    const panelW = Math.min(width - scaleUi(96), scaleUi(560));
    const panelH = Math.min(height - scaleUi(260), scaleUi(540));
    const panelTop = centerY - panelH / 2;

    this.detailOverlay = this.scene.add.container(0, 0).setDepth(620);

    const blocker = this.scene.add.rectangle(centerX, centerY, width, height, 0x000000, 0.52)
      .setInteractive({ useHandCursor: false });
    blocker.on('pointerdown', () => {
      this.detailOverlay?.destroy(true);
      this.detailOverlay = null;
    });
    this.detailOverlay.add(blocker);

    this.detailOverlay.add(this.scene.add.rectangle(centerX, centerY, panelW, panelH, 0x132034, 0.98)
      .setStrokeStyle(scaleUi(2), section.accent, 0.95));

    const closeBtn = this.scene.add.text(centerX + panelW / 2 - scaleUi(28), panelTop + scaleUi(24), '×', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.detailOverlay?.destroy(true);
      this.detailOverlay = null;
    });
    this.detailOverlay.add(closeBtn);

    this.detailOverlay.add(this.scene.add.text(centerX, panelTop + scaleUi(52), section.title, {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.detailOverlay.add(this.scene.add.text(centerX, panelTop + scaleUi(86), 'Talent Detail', {
      fontSize: fs(11), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: `#${section.accent.toString(16).padStart(6, '0')}`,
      padding: { x: scaleUi(8), y: scaleUi(5) },
    }).setOrigin(0.5));

    this.detailOverlay.add(this.scene.add.text(centerX - panelW / 2 + scaleUi(28), panelTop + scaleUi(126), section.summary, {
      fontSize: bodyFs(13), color: '#e1ebfb', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(56) },
    }));

    this.detailOverlay.add(this.scene.add.text(centerX - panelW / 2 + scaleUi(28), panelTop + scaleUi(234), section.detail, {
      fontSize: bodyFs(13), color: '#d2deef', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(56) },
    }));

    this.detailOverlay.add(this.scene.add.text(centerX - panelW / 2 + scaleUi(28), panelTop + scaleUi(340), section.description || '暂无更多说明。', {
      fontSize: bodyFs(12), color: '#b5c6de', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(56) },
    }));
  }
}