/**
 * Button.js —— 通用按钮组件
 * ============================================================
 * 【作用】
 *   整个游戏所有按钮（开始游戏、继续、重新开始……）都用这一个组件，
 *   外观、悬停效果、点击音效、按下动画全部统一 —— 改一处，全游戏生效。
 *
 * 【为什么不用 HTML 的 <button>】
 *   游戏画面是一个 canvas，"画"在 canvas 上的按钮才能和游戏元素一起缩放、
 *   一起做动画。用 HTML 按钮会浮在画布外面，窗口一缩放就错位。
 *
 * 【用法】
 *   const btn = new Button(this, 480, 360, '开始游戏', {
 *     onClick: () => this.scene.start(SCENE.GAME)
 *   });
 */

import { FONT, TEXT_COLOR, COLOR } from '../config/constants.js';

export default class Button extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x            按钮中心横坐标
   * @param {number} y            按钮中心纵坐标
   * @param {string} label        按钮文字
   * @param {Object} [options]
   * @param {number} [options.width=260]     按钮宽
   * @param {number} [options.height=58]     按钮高
   * @param {number} [options.fontSize=22]   字号
   * @param {Function} [options.onClick]     点击回调
   * @param {string} [options.variant='primary'] 'primary' 主按钮 / 'ghost' 次要按钮
   */
  constructor(scene, x, y, label, options = {}) {
    super(scene, x, y);

    const {
      width = 260,
      height = 58,
      fontSize = 22,
      onClick = null,
      variant = 'primary'
    } = options;

    this.btnWidth = width;
    this.btnHeight = height;
    this.radius = height / 2;     // 圆角 = 高度一半 → 胶囊形
    this.onClick = onClick;
    this.enabled = true;

    /* ---------- 配色：主按钮亮蓝、次要按钮深灰 ---------- */
    if (variant === 'primary') {
      this.colorBase = COLOR.PRIMARY;
      this.colorHover = 0x6fd8f7;
      this.colorPress = COLOR.PRIMARY_DARK;
      this.textColor = TEXT_COLOR.DARK;
    } else {
      this.colorBase = 0x27303f;
      this.colorHover = 0x333e51;
      this.colorPress = 0x1d2532;
      this.textColor = TEXT_COLOR.MAIN;
    }

    /* ---------- 背景（用 Graphics 画圆角矩形） ---------- */
    this.bg = scene.add.graphics();
    this.drawBg(this.colorBase);

    /* ---------- 文字 ---------- */
    this.label = scene.add
      .text(0, 0, label, {
        fontFamily: FONT.FAMILY,
        fontSize: `${fontSize}px`,
        color: this.textColor,
        fontStyle: 'bold'
      })
      .setOrigin(0.5); // 以文字中心为锚点，才能和按钮居中对齐

    // 把背景和文字装进"容器"（Container），它们会跟着容器一起移动
    this.add([this.bg, this.label]);

    /* ---------- 交互区域 ---------- */
    // Container 本身没有图片，必须显式告诉它"多大范围可点击"
    this.setSize(width, height);
    this.setInteractive({ useHandCursor: true }); // 鼠标移上去变成小手

    /* ---------- 鼠标/触摸事件 ---------- */
    this.on('pointerover', () => {
      if (!this.enabled) return;
      this.drawBg(this.colorHover);
      this.animateScale(1.04);
    });

    this.on('pointerout', () => {
      if (!this.enabled) return;
      this.drawBg(this.colorBase);
      this.animateScale(1);
    });

    this.on('pointerdown', () => {
      if (!this.enabled) return;
      this.drawBg(this.colorPress);
      this.animateScale(0.96);
    });

    this.on('pointerup', () => {
      if (!this.enabled) return;
      this.drawBg(this.colorHover);
      this.animateScale(1.04);

      // 音效（AudioSystem 会判断有没有资源，没有就静默跳过）
      this.scene.events.emit('ui:button-click');

      if (typeof this.onClick === 'function') {
        this.onClick();
      }
    });

    // 最后把容器加入场景显示列表
    scene.add.existing(this);
  }

  /** 按指定颜色重绘背景 */
  drawBg(fillColor) {
    const w = this.btnWidth;
    const h = this.btnHeight;

    this.bg.clear();
    this.bg.fillStyle(fillColor, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, this.radius);

    // 顶部一道淡淡的白色描边，让按钮有一点"立体感"
    this.bg.lineStyle(2, 0xffffff, 0.18);
    this.bg.strokeRoundedRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, this.radius - 1);
  }

  /** 缩放动画（悬停/按下用） */
  animateScale(scale) {
    this.scene.tweens.add({
      targets: this,
      scale: scale,
      duration: 90,
      ease: 'Quad.easeOut'
    });
  }

  /**
   * 启用/禁用按钮（禁用后变灰且不响应点击）
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    this.setAlpha(enabled ? 1 : 0.45);
    this.drawBg(enabled ? this.colorBase : 0x2a2f3a);
  }
}
