import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';
import type { GachaWheelSlot } from '../../systems/gacha/GachaSystem';

export interface GachaPoolView {
  id: string;
  name: string;
  themeColor: string;
  pityText: string;
  singleCostText: string;
  tenCostText: string;
  wheelSlots: GachaWheelSlot[];
  selectedIndex: number;
}

export interface GachaPanelOptions {
  currencyText: string;
  activePoolId: string;
  pools: GachaPoolView[];
  resultLines: string[];
  onSelectPool: (poolId: string) => void;
  onSingle: (poolId: string) => void;
  onTen: (poolId: string) => void;
  onClose?: () => void;
}

const QUALITY_COLOR: Record<string, number> = {
  R: 0x607080,
  SR: 0x2d87d3,
  SSR: 0x8c52d1,
  UR: 0xe39b2e,
};

const UI_TEXTURES = {
  bg: 'ui-gacha-panel-bg',
  play: 'ui-gacha-play',
  close: 'ui-gacha-close',
  next: 'ui-gacha-next',
  prev: 'ui-gacha-prev',
} as const;

export class GachaPanel {
  private scene: Scene;
  private root: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(520).setVisible(false);
  }

  show(options: GachaPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const active = options.pools.find(pool => pool.id === options.activePoolId) || options.pools[0];
    if (!active) return;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root.removeAll(true);
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.84).setInteractive();
    this.root.add(bg);

    const panelX = width / 2;
    const panelY = height / 2;
    const panelW = Math.min(width - scaleUi(24), scaleUi(720));
    const panelH = Math.min(height - scaleUi(36), scaleUi(1240));
    const panelTop = panelY - panelH / 2;

    const panel = this.scene.add.rectangle(panelX, panelY, panelW, panelH, 0x141c2b, 0.97)
      .setStrokeStyle(scaleUi(3), 0x8f75d6, 0.95);
    this.root.add(panel);

    if (this.scene.textures.exists(UI_TEXTURES.bg)) {
      const tile = this.scene.add.tileSprite(panelX, panelY, panelW - 10, panelH - 10, UI_TEXTURES.bg)
        .setTint(0x8e7cc3)
        .setAlpha(0.14);
      this.root.add(tile);
    }

    const header = this.scene.add.rectangle(panelX, panelTop + scaleUi(48), panelW - scaleUi(24), scaleUi(64), 0x1d2640, 0.95)
      .setStrokeStyle(scaleUi(2), 0xd9ccff, 0.45);
    this.root.add(header);

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(36), '转盘召唤', {
      fontSize: fs(28), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.root.add(this.scene.add.text(panelX, panelTop + scaleUi(66), options.currencyText, {
      fontSize: bodyFs(14), color: '#ffe18a', fontFamily: 'Arial',
      wordWrap: { width: panelW - scaleUi(80) },
      align: 'center',
    }).setOrigin(0.5));

    this.createIconButton(panelX + panelW / 2 - scaleUi(62), panelTop + scaleUi(48), scaleUi(92), scaleUi(34), '关闭', 0x8f3d52, UI_TEXTURES.close, () => {
      this.hide();
      options.onClose?.();
    });

    const tabY = panelTop + scaleUi(112);
    options.pools.forEach((pool, index) => {
      const isActive = pool.id === active.id;
      const x = panelX - scaleUi(200) + index * scaleUi(200);
      this.createTextButton(
        x,
        tabY,
        scaleUi(164),
        scaleUi(40),
        this.shortLabel(pool.name, 8),
        isActive ? parseInt(pool.themeColor.replace('#', ''), 16) : 0x39455f,
        () => options.onSelectPool(pool.id),
      );
    });

    this.drawWheel(active, panelX, panelTop + scaleUi(300));

    const titleRowY = panelTop + scaleUi(520);
    this.createSectionBox(panelX, titleRowY + scaleUi(98), panelW - scaleUi(34), scaleUi(196), 0x20263b, parseInt(active.themeColor.replace('#', ''), 16));
    this.root.add(this.scene.add.text(panelX, titleRowY + scaleUi(18), `${active.name} · ${active.pityText}`, {
      fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      align: 'center', wordWrap: { width: panelW - scaleUi(80) },
    }).setOrigin(0.5));

    this.root.add(this.scene.add.text(panelX, titleRowY + scaleUi(48), '奖励预览', {
      fontSize: fs(14), color: '#90d7ff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const previewLines = active.wheelSlots.map((slot, index) => {
      const mark = index === active.selectedIndex ? '➤' : '•';
      return `${mark} ${slot.icon} ${this.shortLabel(slot.label, 10)}  ${slot.quality}`;
    });
    this.root.add(this.scene.add.text(panelX - (panelW / 2) + scaleUi(38), titleRowY + scaleUi(76), previewLines.slice(0, 8).join('\n'), {
      fontSize: bodyFs(13), color: '#f5f7ff', fontFamily: 'Arial', lineSpacing: scaleUi(5),
      wordWrap: { width: panelW - scaleUi(76) },
    }));

    const buttonY = panelTop + scaleUi(740);
    this.createIconButton(panelX - scaleUi(130), buttonY, scaleUi(210), scaleUi(52), `单抽 ${active.singleCostText}`, 0x2f6ca3, UI_TEXTURES.play, () => options.onSingle(active.id));
    this.createIconButton(panelX + scaleUi(130), buttonY, scaleUi(210), scaleUi(52), `十连 ${active.tenCostText}`, 0x8a4e9e, UI_TEXTURES.play, () => options.onTen(active.id));

    const resultY = panelTop + scaleUi(930);
    this.createSectionBox(panelX, resultY, panelW - scaleUi(34), scaleUi(300), 0x18212e, 0x7bcb9e);
    this.root.add(this.scene.add.text(panelX, resultY - scaleUi(122), '最近结果', {
      fontSize: fs(16), color: '#9af0c7', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const lines = options.resultLines.length > 0 ? options.resultLines : ['暂无抽卡记录'];
    this.root.add(this.scene.add.text(panelX - (panelW / 2) + scaleUi(38), resultY - scaleUi(92), lines.slice(0, 7).map(line => this.shortLabel(line, 28)).join('\n'), {
      fontSize: bodyFs(13), color: '#f3f6fb', fontFamily: 'Arial', lineSpacing: scaleUi(7),
      wordWrap: { width: panelW - scaleUi(76) },
    }));
  }

  private drawWheel(pool: GachaPoolView, centerX: number, centerY: number): void {
    const fs = uiFontPx;
    const ringRadius = scaleUi(136);
    this.root.add(this.scene.add.circle(centerX, centerY, ringRadius + scaleUi(34), 0x212948, 0.94).setStrokeStyle(scaleUi(3), parseInt(pool.themeColor.replace('#', ''), 16), 0.95));
    this.root.add(this.scene.add.circle(centerX, centerY, ringRadius - scaleUi(36), 0x101523, 0.98).setStrokeStyle(scaleUi(2), 0xc4b8ef, 0.55));

    const arrowY = centerY - ringRadius - scaleUi(34);
    this.root.add(this.scene.add.text(centerX, arrowY, '▼', {
      fontSize: fs(28), color: '#ffd76a', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    if (this.scene.textures.exists(UI_TEXTURES.prev)) {
      this.root.add(this.scene.add.image(centerX - scaleUi(96), arrowY + scaleUi(2), UI_TEXTURES.prev).setScale(1.25 * (scaleUi(100) / 100)));
    }
    if (this.scene.textures.exists(UI_TEXTURES.next)) {
      this.root.add(this.scene.add.image(centerX + scaleUi(96), arrowY + scaleUi(2), UI_TEXTURES.next).setScale(1.25 * (scaleUi(100) / 100)));
    }

    const slots = pool.wheelSlots.slice(0, 8);
    const count = Math.max(1, slots.length);
    slots.forEach((slot, index) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / count;
      const x = centerX + Math.cos(angle) * ringRadius;
      const y = centerY + Math.sin(angle) * ringRadius;
      const isSelected = index === pool.selectedIndex;
      const fillColor = QUALITY_COLOR[slot.quality] || 0x607080;

      const card = this.scene.add.rectangle(x, y, scaleUi(86), scaleUi(48), fillColor, isSelected ? 1 : 0.86)
        .setStrokeStyle(isSelected ? scaleUi(3) : scaleUi(2), isSelected ? 0xffefb1 : 0xdae5ff, 0.96);
      this.root.add(card);

      this.root.add(this.scene.add.text(x, y - 8, slot.icon, {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial',
      }).setOrigin(0.5));

      this.root.add(this.scene.add.text(x, y + 10, this.shortLabel(slot.label, 5), {
        fontSize: fs(10), color: '#ffffff', fontFamily: 'Arial', align: 'center',
      }).setOrigin(0.5));
    });

    const centerBadge = this.scene.add.circle(centerX, centerY, scaleUi(58), 0x0f1626, 1)
      .setStrokeStyle(scaleUi(3), 0xffffff, 0.75);
    this.root.add(centerBadge);

    if (this.scene.textures.exists(UI_TEXTURES.play)) {
      this.root.add(this.scene.add.image(centerX, centerY - scaleUi(10), UI_TEXTURES.play).setScale(1.5 * (scaleUi(100) / 100)));
    }

    this.root.add(this.scene.add.text(centerX, centerY + 18, 'LUCK', {
      fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));
  }

  private createSectionBox(x: number, y: number, width: number, height: number, fill: number, stroke: number): void {
    const box = this.scene.add.rectangle(x, y, width, height, fill, 0.94)
      .setStrokeStyle(2, stroke, 0.9);
    this.root.add(box);
  }

  private createTextButton(x: number, y: number, width: number, height: number, label: string, color: number, onClick: () => void): void {
    const bg = this.scene.add.rectangle(x, y, width, height, color, 0.95)
      .setStrokeStyle(scaleUi(2), 0xf0f3ff, 0.45)
      .setInteractive({ useHandCursor: true });
    bg.on('pointerdown', onClick);
    this.root.add(bg);

    this.root.add(this.scene.add.text(x, y, label, {
      fontSize: `${scaleUi(15)}px`, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));
  }

  private createIconButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    color: number,
    iconKey: string,
    onClick: () => void,
  ): void {
    const bg = this.scene.add.rectangle(x, y, width, height, color, 0.96)
      .setStrokeStyle(scaleUi(2), 0xf0f3ff, 0.45)
      .setInteractive({ useHandCursor: true });
    bg.on('pointerdown', onClick);
    this.root.add(bg);

    if (this.scene.textures.exists(iconKey)) {
      this.root.add(this.scene.add.image(x - width / 2 + scaleUi(22), y, iconKey).setScale(1.2 * (scaleUi(100) / 100)));
    }

    this.root.add(this.scene.add.text(x + 8, y, this.shortLabel(label, 16), {
      fontSize: `${scaleUi(15)}px`, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));
  }

  private shortLabel(text: string, maxChars: number): string {
    if (text.length <= maxChars) return text;
    return `${text.slice(0, Math.max(1, maxChars - 1))}…`;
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
