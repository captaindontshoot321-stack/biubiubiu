import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';
import { fitImageInBox, getLoadedCharFrameTextureKey } from '../../utils/ab-resources';

export interface CodexEntryView {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  description?: string;
  accent: number;
  locked: boolean;
  isNew?: boolean;
  isActive?: boolean;
  qualityLabel?: string;
  charResourceId?: string;
  badgeText?: string;
  primaryActionLabel?: string;
  primaryActionEnabled?: boolean;
}

export interface CodexTabView {
  id: string;
  label: string;
  accent: number;
  header: string;
  summary: string;
  hasNew?: boolean;
  entries: CodexEntryView[];
}

export interface CodexPanelOptions {
  activeTabId: string;
  activePage: number;
  tabs: CodexTabView[];
  onSelectTab: (tabId: string) => void;
  onChangePage: (page: number) => void;
  onVisibleEntries?: (entryIds: string[]) => void;
  onEntryViewed?: (entryId: string) => void;
  onEntryPrimaryAction?: (entryId: string) => void;
  onClose?: () => void;
}

const PAGE_SIZE = 6;

export class CodexPanel {
  private scene: Scene;
  private root: GameObjects.Container;
  private detailOverlay: GameObjects.Container | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(526).setVisible(false);
  }

  show(options: CodexPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const active = options.tabs.find((tab) => tab.id === options.activeTabId) || options.tabs[0];
    if (!active) return;

    this.root.removeAll(true);
    this.detailOverlay?.destroy(true);
    this.detailOverlay = null;
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8).setInteractive();
    this.root.add(bg);

    const panelX = width / 2;
    const panelY = height / 2;
    const panelW = Math.min(width - scaleUi(48), scaleUi(680));
    const panelH = Math.min(height - scaleUi(110), scaleUi(1020));
    const panelTop = panelY - panelH / 2;
    const pageCount = Math.max(1, Math.ceil(active.entries.length / PAGE_SIZE));
    const activePage = Math.max(0, Math.min(options.activePage, pageCount - 1));
    const pageEntries = active.entries.slice(activePage * PAGE_SIZE, activePage * PAGE_SIZE + PAGE_SIZE);
    options.onVisibleEntries?.(pageEntries.filter((entry) => !entry.locked).map((entry) => entry.id));

    const panel = this.scene.add.rectangle(panelX, panelY, panelW, panelH, 0x131c2c, 0.98)
      .setStrokeStyle(scaleUi(2), active.accent, 0.92);
    this.root.add(panel);

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(34), 'Codex', {
      fontSize: fs(28), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(68), '查看当前解锁、拥有和推进状态，作为营地侧的信息收口页。', {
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

    options.tabs.forEach((tab, index) => {
      const x = panelX + (index - (options.tabs.length - 1) / 2) * scaleUi(130);
      const selected = tab.id === active.id;
      const btn = this.scene.add.text(x, panelTop + scaleUi(116), tab.label, {
        fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: selected ? `#${tab.accent.toString(16).padStart(6, '0')}` : '#33445f',
        padding: { x: scaleUi(14), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => options.onSelectTab(tab.id));
      this.root.add(btn);

      if (tab.hasNew) {
        this.root.add(this.scene.add.circle(x + scaleUi(44), panelTop + scaleUi(108), scaleUi(6), 0xff5c6c, 1));
      }
    });

    const summaryCard = this.scene.add.rectangle(panelX, panelTop + scaleUi(228), panelW - scaleUi(40), scaleUi(110), 0x1a2438, 0.96)
      .setStrokeStyle(scaleUi(2), active.accent, 0.92);
    this.root.add(summaryCard);
    this.root.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(30), panelTop + scaleUi(182), active.header, {
      fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    this.root.add(this.scene.add.text(panelX - panelW / 2 + scaleUi(30), panelTop + scaleUi(214), active.summary, {
      fontSize: bodyFs(13), color: '#dbe6f7', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(70) },
    }));

    const cardsBg = this.scene.add.rectangle(panelX, panelTop + scaleUi(604), panelW - scaleUi(40), scaleUi(620), 0x172132, 0.96)
      .setStrokeStyle(scaleUi(2), 0x4c5f80, 0.86);
    this.root.add(cardsBg);

    const cards: GameObjects.Container[] = [];
    pageEntries.forEach((entry, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const cardW = (panelW - scaleUi(62)) / 2;
      const cardH = scaleUi(174);
      const cardX = panelX - panelW / 2 + scaleUi(22) + cardW / 2 + col * (cardW + scaleUi(18));
      const cardY = panelTop + scaleUi(360) + row * scaleUi(192);
      const card = this.scene.add.container(0, 0).setAlpha(0).setY(scaleUi(18));

      const bgColor = entry.locked ? 0x1f2633 : 0x1c2840;
      const strokeAlpha = entry.locked ? 0.35 : 0.95;
      const bgRect = this.scene.add.rectangle(cardX, cardY, cardW, cardH, bgColor, 0.98)
        .setStrokeStyle(scaleUi(2), entry.accent, entry.isActive ? 1 : strokeAlpha);
      card.add(bgRect);

      if (entry.isActive) {
        card.add(this.scene.add.rectangle(cardX, cardY, cardW - scaleUi(8), cardH - scaleUi(8))
          .setStrokeStyle(scaleUi(2), 0xf8f3bf, 0.92));
      }

      const iconFrame = this.scene.add.rectangle(cardX - cardW / 2 + scaleUi(52), cardY - scaleUi(36), scaleUi(74), scaleUi(74), 0x0f1725, 0.98)
        .setStrokeStyle(scaleUi(2), entry.accent, entry.locked ? 0.28 : 0.92);
      card.add(iconFrame);

      const textureKey = entry.charResourceId ? getLoadedCharFrameTextureKey(this.scene, entry.charResourceId) : null;
      if (textureKey) {
        const image = this.scene.add.image(cardX - cardW / 2 + scaleUi(52), cardY - scaleUi(34), textureKey).setOrigin(0.5);
        fitImageInBox(image, scaleUi(60), scaleUi(60));
        image.setAlpha(entry.locked ? 0.45 : 1);
        card.add(image);
      } else {
        card.add(this.scene.add.text(cardX - cardW / 2 + scaleUi(52), cardY - scaleUi(34), entry.badgeText || '?', {
          fontSize: fs(22), color: entry.locked ? '#6d7888' : '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5));
      }

      const chipText = entry.locked ? 'LOCKED' : (entry.isActive ? 'CURRENT' : (entry.isNew ? 'NEW' : (entry.qualityLabel || 'OPEN')));
      const chip = this.scene.add.text(cardX + cardW / 2 - scaleUi(14), cardY - cardH / 2 + scaleUi(16), chipText, {
        fontSize: fs(10), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: `#${entry.accent.toString(16).padStart(6, '0')}`,
        padding: { x: scaleUi(6), y: scaleUi(4) },
      }).setOrigin(1, 0).setAlpha(entry.locked ? 0.5 : 1);
      card.add(chip);

      card.add(this.scene.add.text(cardX - cardW / 2 + scaleUi(100), cardY - scaleUi(70), entry.title, {
        fontSize: fs(17), color: entry.locked ? '#95a1b4' : '#ffffff', fontFamily: 'Arial', fontStyle: 'bold', wordWrap: { width: cardW - scaleUi(122) },
      }));

      card.add(this.scene.add.text(cardX - cardW / 2 + scaleUi(100), cardY - scaleUi(36), entry.subtitle, {
        fontSize: bodyFs(11), color: entry.locked ? '#748195' : '#9fc2ff', fontFamily: 'Arial', wordWrap: { width: cardW - scaleUi(122) },
      }));

      card.add(this.scene.add.text(cardX - cardW / 2 + scaleUi(18), cardY + scaleUi(8), entry.detail, {
        fontSize: bodyFs(12), color: entry.locked ? '#7c8797' : '#dce8ff', fontFamily: 'Arial', lineSpacing: scaleUi(5), wordWrap: { width: cardW - scaleUi(36) },
      }));

      if (!entry.locked) {
        card.add(this.scene.add.rectangle(cardX, cardY, cardW - scaleUi(10), cardH - scaleUi(10))
          .setStrokeStyle(1, 0xffffff, 0.12));
      }

      const hitZone = this.scene.add.zone(cardX, cardY, cardW, cardH).setOrigin(0.5);
      if (!entry.locked) {
        hitZone.setInteractive({ useHandCursor: true });
        hitZone.on('pointerdown', () => {
          options.onEntryViewed?.(entry.id);
          this.showDetailOverlay(entry, options);
        });
      }
      card.add(hitZone);

      if (entry.primaryActionLabel) {
        const actionEnabled = entry.primaryActionEnabled !== false;
        const actionButton = this.scene.add.text(cardX + cardW / 2 - scaleUi(16), cardY + cardH / 2 - scaleUi(14), entry.primaryActionLabel, {
          fontSize: fs(10), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
          backgroundColor: actionEnabled ? `#${entry.accent.toString(16).padStart(6, '0')}` : '#4e5968',
          padding: { x: scaleUi(8), y: scaleUi(5) },
        }).setOrigin(1, 1).setAlpha(actionEnabled ? 1 : 0.48);
        if (actionEnabled) {
          actionButton.setInteractive({ useHandCursor: true });
          actionButton.on('pointerdown', () => {
            options.onEntryPrimaryAction?.(entry.id);
          });
        }
        card.add(actionButton);
      }

      if (entry.isNew && !entry.locked) {
        this.scene.tweens.add({
          targets: bgRect,
          alpha: { from: 0.82, to: 1 },
          duration: 620,
          yoyo: true,
          repeat: 1,
          delay: 80 * index,
        });
      }

      this.root.add(card);
      cards.push(card);
    });

    cards.forEach((card, index) => {
      this.scene.tweens.add({
        targets: card,
        alpha: 1,
        y: 0,
        duration: 180,
        delay: 40 * index,
        ease: 'Cubic.Out',
      });
    });

    this.root.add(this.scene.add.text(panelX, panelTop + panelH - scaleUi(28), `${activePage + 1} / ${pageCount}`, {
      fontSize: fs(12), color: '#b4c3d9', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const createPageButton = (x: number, label: string, enabled: boolean, nextPage: number): void => {
      const btn = this.scene.add.text(x, panelTop + panelH - scaleUi(30), label, {
        fontSize: fs(12), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: enabled ? '#395276' : '#495463',
        padding: { x: scaleUi(10), y: scaleUi(6) },
      }).setOrigin(0.5).setAlpha(enabled ? 1 : 0.45);
      if (enabled) {
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => options.onChangePage(nextPage));
      }
      this.root.add(btn);
    };

    createPageButton(panelX - scaleUi(88), 'Prev', activePage > 0, activePage - 1);
    createPageButton(panelX + scaleUi(88), 'Next', activePage < pageCount - 1, activePage + 1);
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

  private showDetailOverlay(entry: CodexEntryView, options: CodexPanelOptions): void {
    this.detailOverlay?.destroy(true);

    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const centerX = width / 2;
    const centerY = height / 2;
    const panelW = Math.min(width - scaleUi(92), scaleUi(560));
    const panelH = Math.min(height - scaleUi(260), scaleUi(560));
    const topY = centerY - panelH / 2;

    this.detailOverlay = this.scene.add.container(0, 0).setDepth(620);

    const blocker = this.scene.add.rectangle(centerX, centerY, width, height, 0x000000, 0.52)
      .setInteractive({ useHandCursor: false });
    blocker.on('pointerdown', () => {
      this.detailOverlay?.destroy(true);
      this.detailOverlay = null;
    });
    this.detailOverlay.add(blocker);

    this.detailOverlay.add(this.scene.add.rectangle(centerX, centerY, panelW, panelH, 0x132034, 0.98)
      .setStrokeStyle(scaleUi(2), entry.accent, 0.95));

    const closeBtn = this.scene.add.text(centerX + panelW / 2 - scaleUi(28), topY + scaleUi(24), '×', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      this.detailOverlay?.destroy(true);
      this.detailOverlay = null;
    });
    this.detailOverlay.add(closeBtn);

    this.detailOverlay.add(this.scene.add.rectangle(centerX, topY + scaleUi(92), scaleUi(96), scaleUi(96), 0x0e1726, 0.98)
      .setStrokeStyle(scaleUi(2), entry.accent, 0.92));

    const textureKey = entry.charResourceId ? getLoadedCharFrameTextureKey(this.scene, entry.charResourceId) : null;
    if (textureKey) {
      const image = this.scene.add.image(centerX, topY + scaleUi(92), textureKey).setOrigin(0.5);
      fitImageInBox(image, scaleUi(78), scaleUi(78));
      this.detailOverlay.add(image);
    } else {
      this.detailOverlay.add(this.scene.add.text(centerX, topY + scaleUi(92), entry.badgeText || '?', {
        fontSize: fs(30), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
    }

    this.detailOverlay.add(this.scene.add.text(centerX, topY + scaleUi(158), entry.title, {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.detailOverlay.add(this.scene.add.text(centerX, topY + scaleUi(188), entry.subtitle, {
      fontSize: bodyFs(12), color: '#9fc2ff', fontFamily: 'Arial',
    }).setOrigin(0.5));

    this.detailOverlay.add(this.scene.add.text(centerX, topY + scaleUi(222), entry.qualityLabel || 'OPEN', {
      fontSize: fs(11), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: `#${entry.accent.toString(16).padStart(6, '0')}`,
      padding: { x: scaleUi(8), y: scaleUi(5) },
    }).setOrigin(0.5));

    this.detailOverlay.add(this.scene.add.text(centerX - panelW / 2 + scaleUi(28), topY + scaleUi(264), entry.detail, {
      fontSize: bodyFs(13), color: '#e1ebfb', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(56) },
    }));

    this.detailOverlay.add(this.scene.add.text(centerX - panelW / 2 + scaleUi(28), topY + scaleUi(368), entry.description || '暂无更多说明。', {
      fontSize: bodyFs(12), color: '#b5c6de', fontFamily: 'Arial', lineSpacing: scaleUi(6), wordWrap: { width: panelW - scaleUi(56) },
    }));

    if (entry.primaryActionLabel) {
      const actionEnabled = entry.primaryActionEnabled !== false;
      const actionBtn = this.scene.add.text(centerX, topY + panelH - scaleUi(34), entry.primaryActionLabel, {
        fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: actionEnabled ? `#${entry.accent.toString(16).padStart(6, '0')}` : '#4e5968',
        padding: { x: scaleUi(18), y: scaleUi(8) },
      }).setOrigin(0.5).setAlpha(actionEnabled ? 1 : 0.5);
      if (actionEnabled) {
        actionBtn.setInteractive({ useHandCursor: true });
        actionBtn.on('pointerdown', () => {
          options.onEntryPrimaryAction?.(entry.id);
          this.detailOverlay?.destroy(true);
          this.detailOverlay = null;
        });
      }
      this.detailOverlay.add(actionBtn);
    }
  }
}