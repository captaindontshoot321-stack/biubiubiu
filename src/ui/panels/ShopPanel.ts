import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';

export interface ShopTabView {
  id: string;
  name: string;
  description: string;
  icon: string;
  refreshText: string;
}

export interface ShopGoodsView {
  id: string;
  name: string;
  icon: string;
  description: string;
  quality: string;
  amount: number;
  priceText: string;
  limitText: string;
  canBuy: boolean;
}

export interface ShopPanelOptions {
  currencyText: string;
  activeTabId: string;
  tabs: ShopTabView[];
  goods: ShopGoodsView[];
  onSelectTab: (tabId: string) => void;
  onRefreshTab: (tabId: string) => void;
  onBuy: (goodsId: string) => void;
  onClose?: () => void;
}

const QUALITY_COLORS: Record<string, string> = {
  R: '#a5b7c8',
  SR: '#6bc1ff',
  SSR: '#c287ff',
  UR: '#ffbf66',
};

export class ShopPanel {
  private scene: Scene;
  private root: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(530).setVisible(false);
  }

  show(options: ShopPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const active = options.tabs.find((tab) => tab.id === options.activeTabId) || options.tabs[0];
    if (!active) return;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root.removeAll(true);
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.78).setInteractive();
    this.root.add(bg);

    const panel = this.scene.add.rectangle(width / 2, height / 2, width - scaleUi(56), height - scaleUi(96), 0x142033, 0.98)
      .setStrokeStyle(scaleUi(2), 0x84a9d6, 0.9);
    this.root.add(panel);

    this.root.add(this.scene.add.text(width / 2, scaleUi(96), 'Camp Shop', {
      fontSize: fs(26), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    this.root.add(this.scene.add.text(width / 2, scaleUi(126), options.currencyText, {
      fontSize: bodyFs(14), color: '#ffe08b', fontFamily: 'Arial',
    }).setOrigin(0.5));

    const close = this.scene.add.text(width - scaleUi(96), scaleUi(96), '[ Close ]', {
      fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#7f2f2f', padding: { x: scaleUi(12), y: scaleUi(6) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(close);

    const tabY = scaleUi(172);
    options.tabs.forEach((tab, index) => {
      const x = width / 2 - ((options.tabs.length - 1) * scaleUi(128)) / 2 + index * scaleUi(128);
      const selected = tab.id === active.id;
      const btn = this.scene.add.text(x, tabY, `${tab.icon} ${tab.name}`, {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: selected ? '#486a8d' : '#2d3d55', padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => options.onSelectTab(tab.id));
      this.root.add(btn);
    });

    this.root.add(this.scene.add.text(scaleUi(78), scaleUi(214), active.description, {
      fontSize: fs(13), color: '#a8bdd6', fontFamily: 'Arial', wordWrap: { width: width - scaleUi(156) },
    }));

    const refreshBtn = this.scene.add.text(width - scaleUi(120), scaleUi(214), active.refreshText, {
      fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#355f3f', padding: { x: scaleUi(10), y: scaleUi(6) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    refreshBtn.on('pointerdown', () => options.onRefreshTab(active.id));
    this.root.add(refreshBtn);

    let y = scaleUi(262);
    for (const goods of options.goods) {
      const card = this.scene.add.rectangle(width / 2, y, width - scaleUi(110), scaleUi(84), 0x1b2a42, 0.96)
        .setStrokeStyle(scaleUi(2), 0x47688f, 0.72);
      this.root.add(card);

      this.root.add(this.scene.add.text(scaleUi(84), y - scaleUi(18), `${goods.icon} ${goods.name} x${goods.amount}`, {
        fontSize: fs(16), color: QUALITY_COLORS[goods.quality] || '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }));

      this.root.add(this.scene.add.text(scaleUi(84), y + scaleUi(6), goods.description, {
        fontSize: fs(12), color: '#d5e1ef', fontFamily: 'Arial', wordWrap: { width: width - scaleUi(300) },
      }));

      this.root.add(this.scene.add.text(width - scaleUi(268), y - scaleUi(16), goods.priceText, {
        fontSize: fs(14), color: '#ffe08b', fontFamily: 'Arial', fontStyle: 'bold', align: 'right',
      }).setOrigin(1, 0));

      this.root.add(this.scene.add.text(width - scaleUi(268), y + scaleUi(8), goods.limitText, {
        fontSize: fs(12), color: '#99b2c9', fontFamily: 'Arial', align: 'right',
      }).setOrigin(1, 0));

      const buyBtn = this.scene.add.text(width - scaleUi(96), y, goods.canBuy ? 'Buy' : 'Locked', {
        fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial',
        backgroundColor: goods.canBuy ? '#2f698d' : '#555555', padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: goods.canBuy });
      if (goods.canBuy) {
        buyBtn.on('pointerdown', () => options.onBuy(goods.id));
      }
      this.root.add(buyBtn);

      y += scaleUi(96);
    }

    if (options.goods.length === 0) {
      this.root.add(this.scene.add.text(width / 2, height / 2, 'No goods available for this tab', {
        fontSize: fs(15), color: '#9bb0c9', fontFamily: 'Arial',
      }).setOrigin(0.5));
    }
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