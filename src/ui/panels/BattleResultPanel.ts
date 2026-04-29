import { Scene, GameObjects } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';
import { fitImageInBox, getLoadedItemIconTextureKey } from '../../utils/ab-resources';

const CARDS_PER_SECTION_PAGE = 4;

export interface BattleResultRewardCard {
  icon: string;
  iconResourceId?: string;
  title: string;
  detail?: string;
  accentColor?: string;
  quantityText?: string;
  rarityTier?: number;
}

export interface BattleResultRewardSection {
  title: string;
  accentColor: string;
  lines?: string[];
  cards?: BattleResultRewardCard[];
  emptyText?: string;
}

export interface BattleResultPanelData {
  outcome: 'victory' | 'defeat';
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeColor?: string;
  summaryLines: string[];
  rewardSections: BattleResultRewardSection[];
  returnLabel?: string;
  retryLabel?: string;
  onReturn: () => void;
  onRetry: () => void;
}

export class BattleResultPanel {
  private readonly scene: Scene;
  private root: GameObjects.Container | null = null;
  private currentData: BattleResultPanelData | null = null;
  private currentRewardPage = 0;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  show(data: BattleResultPanelData): void {
    this.currentData = data;
    this.currentRewardPage = 0;
    this.render(true);
  }

  hide(): void {
    this.root?.destroy(true);
    this.root = null;
  }

  destroy(): void {
    this.hide();
    this.currentData = null;
  }

  private render(animate: boolean): void {
    this.hide();
    const data = this.currentData;
    if (!data) {
      return;
    }

    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;
    const panelWidth = Math.min(GAME_WIDTH - scaleUi(72), scaleUi(620));
    const sectionWidth = panelWidth - scaleUi(44);
    const sectionGap = scaleUi(18);
    const summaryHeight = scaleUi(112);
    const pageCount = this.getRewardPageCount(data.rewardSections);
    const pagedSections = data.rewardSections.map((section) => this.sliceSectionForPage(section, this.currentRewardPage));
    const rewardSectionHeights = pagedSections.map((section) => this.measureSectionHeight(section, sectionWidth));
    const rewardContentHeight = rewardSectionHeights.reduce((sum, height) => sum + height, 0)
      + Math.max(0, rewardSectionHeights.length - 1) * sectionGap;
    const paginationHeight = pageCount > 1 ? scaleUi(46) : 0;
    const desiredHeight = scaleUi(442) + summaryHeight + rewardContentHeight + paginationHeight;
    const panelHeight = Math.min(GAME_HEIGHT - scaleUi(100), Math.max(scaleUi(680), desiredHeight));
    const panelLeft = centerX - panelWidth / 2;
    const panelTop = centerY - panelHeight / 2;
    const titleColor = data.outcome === 'victory' ? '#ffd86b' : '#ff8b7a';
    const summaryTop = panelTop + scaleUi(200);
    const rewardTop = summaryTop + summaryHeight + scaleUi(54);
    const paginationY = rewardTop + rewardContentHeight + scaleUi(24);
    const buttonY = panelTop + panelHeight - scaleUi(74);
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root = this.scene.add.container(0, 0).setDepth(12000).setScrollFactor(0);
    const root = this.root;
    const panelContent = this.scene.add.container(0, 0).setScrollFactor(0);
    const animatedCards: GameObjects.Container[] = [];
    root.add(panelContent);

    const blocker = this.scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x04060b, 0.82)
      .setOrigin(0)
      .setScrollFactor(0)
      .setInteractive();
    root.addAt(blocker, 0);

    const frame = this.scene.add.graphics().setScrollFactor(0);
    frame.fillStyle(0x0f1624, 0.97);
    frame.fillRoundedRect(panelLeft, panelTop, panelWidth, panelHeight, scaleUi(24));
    frame.lineStyle(scaleUi(3), data.outcome === 'victory' ? 0xc89f43 : 0xa44949, 0.92);
    frame.strokeRoundedRect(panelLeft, panelTop, panelWidth, panelHeight, scaleUi(24));
    frame.fillStyle(0x162238, 0.9);
    frame.fillRoundedRect(panelLeft + scaleUi(18), panelTop + scaleUi(18), panelWidth - scaleUi(36), scaleUi(138), scaleUi(18));
    frame.fillStyle(0xffffff, 0.04);
    frame.fillEllipse(centerX, panelTop + scaleUi(30), panelWidth * 0.62, scaleUi(80));
    frame.lineStyle(scaleUi(2), 0xffffff, 0.08);
    frame.strokeRoundedRect(panelLeft + scaleUi(18), panelTop + scaleUi(18), panelWidth - scaleUi(36), scaleUi(138), scaleUi(18));
    panelContent.add(frame);

    const titleText = this.scene.add.text(centerX, panelTop + scaleUi(68), data.title, {
      fontSize: fs(34), color: titleColor, fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0);
    panelContent.add(titleText);

    const subtitleText = this.scene.add.text(centerX, panelTop + scaleUi(112), data.subtitle, {
      fontSize: bodyFs(16), color: '#d8deea', fontFamily: 'Arial', fontStyle: 'bold', align: 'center',
      wordWrap: { width: panelWidth - scaleUi(84) },
    }).setOrigin(0.5).setScrollFactor(0);
    panelContent.add(subtitleText);

    if (data.badgeText) {
      const badgeBg = this.scene.add.text(centerX, panelTop + scaleUi(156), ` ${data.badgeText} `, {
        fontSize: fs(18), color: '#081018', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: data.badgeColor || '#e8c15a', padding: { x: scaleUi(14), y: scaleUi(7) },
      }).setOrigin(0.5).setScrollFactor(0);
      panelContent.add(badgeBg);
    }

    const summaryTitle = this.scene.add.text(panelLeft + scaleUi(30), summaryTop - scaleUi(30), '战斗摘要', {
      fontSize: fs(18), color: '#f3f6fb', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setScrollFactor(0);
    panelContent.add(summaryTitle);

    const summaryBg = this.scene.add.graphics().setScrollFactor(0);
    summaryBg.fillStyle(0x0b111c, 0.88);
    summaryBg.fillRoundedRect(panelLeft + scaleUi(22), summaryTop, panelWidth - scaleUi(44), summaryHeight, scaleUi(16));
    summaryBg.lineStyle(scaleUi(2), 0xffffff, 0.06);
    summaryBg.strokeRoundedRect(panelLeft + scaleUi(22), summaryTop, panelWidth - scaleUi(44), summaryHeight, scaleUi(16));
    panelContent.add(summaryBg);

    data.summaryLines.forEach((line, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = panelLeft + scaleUi(42) + column * (panelWidth * 0.46);
      const y = summaryTop + scaleUi(28) + row * scaleUi(34);
      const text = this.scene.add.text(x, y, line, {
        fontSize: bodyFs(15), color: '#c8d2e2', fontFamily: 'Arial',
      }).setOrigin(0, 0.5).setScrollFactor(0);
      panelContent.add(text);
    });

    const rewardsTitle = this.scene.add.text(panelLeft + scaleUi(30), rewardTop - scaleUi(30), data.outcome === 'victory' ? '结算奖励' : '结果说明', {
      fontSize: fs(18), color: '#f3f6fb', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setScrollFactor(0);
    panelContent.add(rewardsTitle);

    let sectionY = rewardTop;
    pagedSections.forEach((section, index) => {
      const sectionHeight = rewardSectionHeights[index] || scaleUi(118);
      const sectionContainer = this.scene.add.container(0, 0).setScrollFactor(0);
      const sectionBg = this.scene.add.graphics().setScrollFactor(0);
      sectionBg.fillStyle(0x0b111c, 0.92);
      sectionBg.fillRoundedRect(panelLeft + scaleUi(22), sectionY, sectionWidth, sectionHeight, scaleUi(16));
      sectionBg.lineStyle(scaleUi(2), parseInt(section.accentColor.replace('#', ''), 16), 0.55);
      sectionBg.strokeRoundedRect(panelLeft + scaleUi(22), sectionY, sectionWidth, sectionHeight, scaleUi(16));
      sectionBg.fillStyle(parseInt(section.accentColor.replace('#', ''), 16), 0.18);
      sectionBg.fillRoundedRect(panelLeft + scaleUi(34), sectionY + scaleUi(16), scaleUi(6), sectionHeight - scaleUi(32), scaleUi(4));
      sectionContainer.add(sectionBg);

      const title = this.scene.add.text(panelLeft + scaleUi(40), sectionY + scaleUi(24), section.title, {
        fontSize: fs(16), color: section.accentColor, fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0, 0.5).setScrollFactor(0);
      sectionContainer.add(title);

      const cards = section.cards || [];
      if (cards.length > 0) {
        const cardLeft = panelLeft + scaleUi(40);
        const cardTop = sectionY + scaleUi(48);
        const cardGap = scaleUi(12);
        const cardWidth = (sectionWidth - scaleUi(50) - cardGap) / 2;
        const cardHeight = scaleUi(58);
        cards.forEach((card, cardIndex) => {
          const column = cardIndex % 2;
          const row = Math.floor(cardIndex / 2);
          const x = cardLeft + column * (cardWidth + cardGap);
          const y = cardTop + row * (cardHeight + cardGap);
          const cardView = this.createRewardCard(x, y, cardWidth, cardHeight, card, section.accentColor);
          sectionContainer.add(cardView);
          animatedCards.push(cardView);
        });
      } else {
        const lines = (section.lines && section.lines.length > 0) ? section.lines : [section.emptyText || '无'];
        const content = this.scene.add.text(panelLeft + scaleUi(40), sectionY + scaleUi(50), lines.join('\n'), {
          fontSize: bodyFs(14), color: '#d2d9e4', fontFamily: 'Arial', lineSpacing: scaleUi(6),
          wordWrap: { width: sectionWidth - scaleUi(36) },
        }).setOrigin(0, 0).setScrollFactor(0);
        sectionContainer.add(content);
      }

      panelContent.add(sectionContainer);
      sectionY += sectionHeight + sectionGap;
    });

    if (pageCount > 1) {
      const pageLabel = this.scene.add.text(centerX, paginationY, `${this.currentRewardPage + 1} / ${pageCount}`, {
        fontSize: fs(14), color: '#dce5f2', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5).setScrollFactor(0);
      panelContent.add(pageLabel);

      const prevButton = this.createMiniButton(centerX - scaleUi(76), paginationY, '上一页', this.currentRewardPage > 0, () => this.changeRewardPage(-1));
      const nextButton = this.createMiniButton(centerX + scaleUi(76), paginationY, '下一页', this.currentRewardPage < pageCount - 1, () => this.changeRewardPage(1));
      panelContent.add(prevButton);
      panelContent.add(nextButton);
    }

    const retryButton = this.createButton(centerX - scaleUi(118), buttonY, data.retryLabel || '再次挑战', '#365f9c', data.onRetry);
    const returnButton = this.createButton(centerX + scaleUi(118), buttonY, data.returnLabel || '返回营地', '#3e7a4a', data.onReturn);
    panelContent.add(retryButton);
    panelContent.add(returnButton);

    if (animate) {
      blocker.setAlpha(0);
      panelContent.setAlpha(0);
      panelContent.setScale(0.96);
      panelContent.setY(scaleUi(16));
      this.scene.tweens.add({ targets: blocker, alpha: 1, duration: 220, ease: 'Quad.easeOut' });
      this.scene.tweens.add({ targets: panelContent, alpha: 1, scaleX: 1, scaleY: 1, y: 0, duration: 260, ease: 'Back.easeOut' });
      animatedCards.forEach((card, index) => {
        card.setAlpha(0);
        card.setScale(0.92);
        card.y += scaleUi(8);
        this.scene.tweens.add({
          targets: card,
          alpha: 1,
          scaleX: 1,
          scaleY: 1,
          y: card.y - scaleUi(8),
          duration: 180,
          delay: 70 + index * 35,
          ease: 'Quad.easeOut',
        });
      });
    }
  }

  private createRewardCard(x: number, y: number, width: number, height: number, card: BattleResultRewardCard, sectionColor: string): GameObjects.Container {
    const container = this.scene.add.container(0, 0).setScrollFactor(0);
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const cardColor = card.accentColor || sectionColor;
    const numericColor = parseInt(cardColor.replace('#', ''), 16);
    const rarityTier = Math.max(0, card.rarityTier || 0);

    const glow = this.scene.add.graphics().setScrollFactor(0);
    glow.fillStyle(numericColor, 0.08 + Math.min(0.16, rarityTier * 0.04));
    glow.fillRoundedRect(x - scaleUi(2), y - scaleUi(2), width + scaleUi(4), height + scaleUi(4), scaleUi(16));
    container.add(glow);

    const cardBg = this.scene.add.graphics().setScrollFactor(0);
    cardBg.fillStyle(0x152133, 0.98);
    cardBg.fillRoundedRect(x, y, width, height, scaleUi(14));
    cardBg.lineStyle(scaleUi(2), numericColor, 0.42 + Math.min(0.24, rarityTier * 0.06));
    cardBg.strokeRoundedRect(x, y, width, height, scaleUi(14));
    container.add(cardBg);

    const iconPlate = this.scene.add.graphics().setScrollFactor(0);
    iconPlate.fillStyle(numericColor, 0.2);
    iconPlate.fillCircle(x + scaleUi(28), y + height / 2, scaleUi(17));
    container.add(iconPlate);

    const iconTextureKey = card.iconResourceId ? getLoadedItemIconTextureKey(this.scene, card.iconResourceId) : null;
    if (iconTextureKey) {
      const iconImage = this.scene.add.image(x + scaleUi(28), y + height / 2, iconTextureKey).setOrigin(0.5).setScrollFactor(0);
      fitImageInBox(iconImage, scaleUi(24), scaleUi(24));
      container.add(iconImage);
    } else {
      const icon = this.scene.add.text(x + scaleUi(28), y + height / 2, card.icon, {
        fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5).setScrollFactor(0);
      container.add(icon);
    }

    const titleText = this.scene.add.text(x + scaleUi(54), y + scaleUi(18), card.title, {
      fontSize: fs(14), color: '#f3f6fb', fontFamily: 'Arial', fontStyle: 'bold',
      wordWrap: { width: width - scaleUi(110) },
    }).setOrigin(0, 0.5).setScrollFactor(0);
    container.add(titleText);

    if (card.detail) {
      const detailText = this.scene.add.text(x + scaleUi(54), y + scaleUi(38), card.detail, {
        fontSize: bodyFs(11), color: '#aeb9ca', fontFamily: 'Arial',
        wordWrap: { width: width - scaleUi(76) },
      }).setOrigin(0, 0.5).setScrollFactor(0);
      container.add(detailText);
    }

    if (card.quantityText) {
      const quantityText = this.scene.add.text(x + width - scaleUi(16), y + scaleUi(18), card.quantityText, {
        fontSize: fs(12), color: cardColor, fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(1, 0.5).setScrollFactor(0);
      container.add(quantityText);
    }

    if (rarityTier >= 2) {
      this.scene.tweens.add({
        targets: glow,
        alpha: { from: 0.5, to: 0.9 },
        duration: 900 - Math.min(500, rarityTier * 120),
        yoyo: true,
        repeat: -1,
      });
    }

    return container;
  }

  private createButton(x: number, y: number, label: string, backgroundColor: string, onClick: () => void): GameObjects.Container {
    const button = this.scene.add.container(0, 0).setScrollFactor(0);
    const fs = uiFontPx;
    const labelText = this.scene.add.text(x, y, label, {
      fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor, padding: { x: scaleUi(24), y: scaleUi(12) },
    }).setOrigin(0.5).setScrollFactor(0).setInteractive({ useHandCursor: true });

    labelText.on('pointerdown', () => onClick());
    labelText.on('pointerover', () => labelText.setScale(1.04));
    labelText.on('pointerout', () => labelText.setScale(1));

    button.add(labelText);
    return button;
  }

  private createMiniButton(x: number, y: number, label: string, enabled: boolean, onClick: () => void): GameObjects.Container {
    const button = this.scene.add.container(0, 0).setScrollFactor(0);
    const fs = uiFontPx;
    const text = this.scene.add.text(x, y, label, {
      fontSize: fs(13),
      color: enabled ? '#ffffff' : '#71829b',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      backgroundColor: enabled ? '#243754' : '#1a2638',
      padding: { x: scaleUi(12), y: scaleUi(8) },
    }).setOrigin(0.5).setScrollFactor(0);

    if (enabled) {
      text.setInteractive({ useHandCursor: true });
      text.on('pointerdown', () => onClick());
      text.on('pointerover', () => text.setScale(1.04));
      text.on('pointerout', () => text.setScale(1));
    }

    button.add(text);
    return button;
  }

  private changeRewardPage(delta: number): void {
    if (!this.currentData) {
      return;
    }

    const pageCount = this.getRewardPageCount(this.currentData.rewardSections);
    const nextPage = Math.max(0, Math.min(pageCount - 1, this.currentRewardPage + delta));
    if (nextPage === this.currentRewardPage) {
      return;
    }

    this.currentRewardPage = nextPage;
    this.render(false);
  }

  private getRewardPageCount(sections: BattleResultRewardSection[]): number {
    return Math.max(1, ...sections.map((section) => {
      const count = section.cards?.length || 0;
      return count > 0 ? Math.ceil(count / CARDS_PER_SECTION_PAGE) : 1;
    }));
  }

  private sliceSectionForPage(section: BattleResultRewardSection, pageIndex: number): BattleResultRewardSection {
    if (!section.cards || section.cards.length <= CARDS_PER_SECTION_PAGE) {
      return section;
    }

    const start = pageIndex * CARDS_PER_SECTION_PAGE;
    return {
      ...section,
      cards: section.cards.slice(start, start + CARDS_PER_SECTION_PAGE),
    };
  }

  private measureSectionHeight(section: BattleResultRewardSection, sectionWidth: number): number {
    const cards = section.cards || [];
    if (cards.length > 0) {
      const rows = Math.ceil(cards.length / 2);
      return scaleUi(56) + rows * scaleUi(58) + Math.max(0, rows - 1) * scaleUi(12) + scaleUi(18);
    }

    const lines = (section.lines && section.lines.length > 0) ? section.lines : [section.emptyText || '无'];
    const wrappedLineCount = lines.reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / Math.max(18, Math.floor(sectionWidth / scaleUi(18))))), 0);
    return Math.max(scaleUi(108), scaleUi(60) + wrappedLineCount * scaleUi(22));
  }
}
