/**
 * VirtualJoystick — 虚拟摇杆组件
 *
 * 支持触屏和鼠标操作。
 * 左下固定半透明操作区，按住并拖动控制方向，松开归零。
 *
 * 用法：
 *   const joystick = new VirtualJoystick(scene, GAME_WIDTH, GAME_HEIGHT);
 *   // 在 update 中:
 *   hero.moveInput.set(joystick.direction.x, joystick.direction.y);
 */

import { Scene, GameObjects, Input, Math as PMath } from 'phaser';
import { scaleUi } from '../../core/config';

/** 摇杆配置 */
const JOYSTICK_RADIUS = scaleUi(94);     // 底座半径（在原基础上扩大 20%）
const THUMB_RADIUS = scaleUi(28);        // 摇杆拇指半径
const ALPHA_IDLE = 0.22;
const ALPHA_ACTIVE = 0.6;

export class VirtualJoystick {
  public readonly direction: PMath.Vector2 = new PMath.Vector2(0, 0);

  /** 摇杆是否正在被操作 */
  public isActive: boolean = false;

  /** 是否允许输入（弹窗期间禁用） */
  public enabled: boolean = true;

  private scene: Scene;
  private baseGraphics: GameObjects.Graphics;
  private thumbGraphics: GameObjects.Graphics;

  /** 固定摇杆中心点 */
  private baseX: number = 375;
  private baseY: number = 987;

  /** 跟踪的 pointer ID */
  private activePointerId: number = -1;

  constructor(scene: Scene, screenWidth: number, screenHeight: number) {
    this.scene = scene;
    this.baseX = Math.round(screenWidth * 0.5);
    this.baseY = Math.round(screenHeight * 0.78);

    // 创建底座圆环
    this.baseGraphics = scene.add.graphics();
    this.baseGraphics.setDepth(100);
    this.baseGraphics.setAlpha(ALPHA_IDLE);
    this.baseGraphics.setScrollFactor(0);

    // 创建拇指圆
    this.thumbGraphics = scene.add.graphics();
    this.thumbGraphics.setDepth(101);
    this.thumbGraphics.setAlpha(ALPHA_IDLE);
    this.thumbGraphics.setScrollFactor(0);

    this.drawBase();
    this.drawThumb(0, 0);
    this.baseGraphics.setPosition(this.baseX, this.baseY);
    this.thumbGraphics.setPosition(this.baseX, this.baseY);

    // 绑定输入事件
    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerUp, this);
  }

  private drawBase(): void {
    this.baseGraphics.clear();
    this.baseGraphics.lineStyle(2, 0xffffff, 0.16);
    this.baseGraphics.strokeCircle(0, 0, JOYSTICK_RADIUS * 1.45);
    this.baseGraphics.lineStyle(3, 0xffffff, 0.5);
    this.baseGraphics.strokeCircle(0, 0, JOYSTICK_RADIUS);
    this.baseGraphics.fillStyle(0x000000, 0.16);
    this.baseGraphics.fillCircle(0, 0, JOYSTICK_RADIUS);
  }

  private drawThumb(offsetX: number, offsetY: number): void {
    this.thumbGraphics.clear();
    this.thumbGraphics.fillStyle(0xffffff, 0.7);
    this.thumbGraphics.fillCircle(offsetX, offsetY, THUMB_RADIUS);
  }

  private onPointerDown(pointer: Input.Pointer): void {
    if (!this.enabled) return;
    // 只接受固定操作区附近的触摸
    const zoneDx = pointer.x - this.baseX;
    const zoneDy = pointer.y - this.baseY;
    const zoneDist = Math.sqrt(zoneDx * zoneDx + zoneDy * zoneDy);
    if (zoneDist > JOYSTICK_RADIUS * 1.7) return;
    // 已有活跃摇杆则忽略
    if (this.isActive) return;

    this.isActive = true;
    this.activePointerId = pointer.id;
    this.baseGraphics.setAlpha(ALPHA_ACTIVE);

    // 拇指回中
    this.drawThumb(0, 0);
    this.thumbGraphics.setAlpha(ALPHA_ACTIVE);
  }

  private onPointerMove(pointer: Input.Pointer): void {
    if (!this.enabled) return;
    if (!this.isActive || pointer.id !== this.activePointerId) return;

    const dx = pointer.x - this.baseX;
    const dy = pointer.y - this.baseY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // 限制在底座范围内
    let clampedX = dx;
    let clampedY = dy;
    if (dist > JOYSTICK_RADIUS) {
      clampedX = (dx / dist) * JOYSTICK_RADIUS;
      clampedY = (dy / dist) * JOYSTICK_RADIUS;
    }

    // 更新方向向量（归一化到 -1 ~ 1）
    this.direction.set(
      clampedX / JOYSTICK_RADIUS,
      clampedY / JOYSTICK_RADIUS,
    );

    // 更新拇指位置
    this.thumbGraphics.setPosition(this.baseX, this.baseY);
    this.drawThumb(clampedX, clampedY);
  }

  private onPointerUp(pointer: Input.Pointer): void {
    if (!this.enabled) return;
    if (!this.isActive || pointer.id !== this.activePointerId) return;

    this.isActive = false;
    this.activePointerId = -1;
    this.direction.set(0, 0);

    // 回到待机态
    this.baseGraphics.setAlpha(ALPHA_IDLE);
    this.thumbGraphics.setAlpha(ALPHA_IDLE);
    this.drawThumb(0, 0);
  }

  /** 开关摇杆输入 */
  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.isActive = false;
      this.activePointerId = -1;
      this.direction.set(0, 0);
      this.baseGraphics.setAlpha(ALPHA_IDLE);
      this.thumbGraphics.setAlpha(ALPHA_IDLE);
      this.drawThumb(0, 0);
    }
  }

  /** 销毁组件 */
  public destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDown, this);
    this.scene.input.off('pointermove', this.onPointerMove, this);
    this.scene.input.off('pointerup', this.onPointerUp, this);
    this.baseGraphics.destroy();
    this.thumbGraphics.destroy();
  }
}
