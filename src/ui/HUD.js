/**
 * HUD.js —— 屏幕上的常驻信息栏（分数 + 倒计时 + 生命爱心）
 * ============================================================
 * 【设计思路：被动监听】
 *   HUD 不主动问"现在多少分"，而是订阅 EventBus 事件：
 *   谁改了数据谁广播，HUD 听到后自己刷新。
 *   好处：玩家、障碍、系统都不认识 HUD，加新 UI 也不用改它们。
 *
 * 【爱心为什么用图片而不是文字 "♥"】
 *   爱心符号依赖字体支持，某些系统会渲染成空白或方框。
 *   用代码画的贴图（heart-full / heart-empty）在任何环境下都正常。
 */

import { EVENT, FONT, TEXT_COLOR, GAME, DEPTH } from '../config/constants.js';
import { BALANCE } from '../config/balance.js';
import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';

export default class HUD extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    super(scene, 0, 0);

    const maxHp = GameState.get('maxHp');

    /* ---------- 分数（左上角） ---------- */
    this.scoreLabel = scene.add
      .text(24, 18, '分数', {
        fontFamily: FONT.FAMILY,
        fontSize: '15px',
        color: TEXT_COLOR.SUB
      })
      .setOrigin(0, 0);

    this.scoreText = scene.add
      .text(24, 36, '0', {
        fontFamily: FONT.FAMILY,
        fontSize: '32px',
        color: TEXT_COLOR.ACCENT,
        fontStyle: 'bold'
      })
      .setOrigin(0, 0);

    /* ---------- 倒计时（顶部居中，最显眼） ---------- */
    this.timeText = scene.add
      .text(GAME.WIDTH / 2, 16, this.formatTime(BALANCE.world.runDurationSec), {
        fontFamily: FONT.FAMILY,
        fontSize: '30px',
        color: TEXT_COLOR.MAIN,
        fontStyle: 'bold'
      })
      .setOrigin(0.5, 0);

    this.timeLabel = scene.add
      .text(GAME.WIDTH / 2, 52, '坚持到 00:00 就赢了', {
        fontFamily: FONT.FAMILY,
        fontSize: '13px',
        color: TEXT_COLOR.SUB
      })
      .setOrigin(0.5, 0);

    /* ---------- 生命（右上角） ---------- */
    this.hpLabel = scene.add
      .text(GAME.WIDTH - 24, 18, '生命', {
        fontFamily: FONT.FAMILY,
        fontSize: '15px',
        color: TEXT_COLOR.SUB
      })
      .setOrigin(1, 0);

    this.add([this.scoreLabel, this.scoreText, this.timeText, this.timeLabel, this.hpLabel]);

    /* ---------- 爱心图标：按最大生命一次性造好 ---------- */
    this.heartSize = 22;
    this.heartGap = 8;
    this.hearts = [];

    const totalWidth = maxHp * this.heartSize + (maxHp - 1) * this.heartGap;
    const startX = GAME.WIDTH - 24 - totalWidth + this.heartSize / 2;
    const heartY = 42;

    for (let i = 0; i < maxHp; i++) {
      const heart = scene.add
        .image(startX + i * (this.heartSize + this.heartGap), heartY, 'heart-full')
        .setOrigin(0.5, 0);

      this.hearts.push(heart);
      this.add(heart);
    }

    // UI 永远盖在游戏元素之上
    this.setDepth(DEPTH.UI);

    scene.add.existing(this);

    /* ---------- 订阅事件 ---------- */
    EventBus.on(EVENT.SCORE_CHANGED, this.onScoreChanged, this);
    EventBus.on(EVENT.HP_CHANGED, this.onHpChanged, this);
    EventBus.on(EVENT.TIME_CHANGED, this.onTimeChanged, this);

    // 先用当前状态渲染一次
    this.onScoreChanged({ score: GameState.get('score') });
    this.onHpChanged({ hp: GameState.get('hp'), maxHp: maxHp });
  }

  /* ========== 事件回调 ========== */

  /** 分数变化：只更新文字（跑酷里分数一直在涨，加动画会抽搐） */
  onScoreChanged({ score }) {
    if (!this.scoreText || !this.active) return;
    this.scoreText.setText(String(score));
  }

  /** 倒计时变化 */
  onTimeChanged({ remain }) {
    if (!this.timeText || !this.active) return;

    this.timeText.setText(this.formatTime(remain));

    // 最后 10 秒变红，制造紧张感
    this.timeText.setColor(remain <= 10 ? '#ef476f' : '#e9eef7');

    // 最后 10 秒每秒放大一下，像心跳
    if (remain <= 10 && remain > 0) {
      this.scene.tweens.add({
        targets: this.timeText,
        scale: { from: 1.18, to: 1 },
        duration: 220,
        ease: 'Quad.easeOut'
      });
    }
  }

  /** 生命变化：爱心换成实心/空心 */
  onHpChanged({ hp }) {
    if (!this.hearts || !this.active) return;

    this.hearts.forEach((heart, index) => {
      if (!heart.active) return;

      const isFilled = index < hp;
      heart.setTexture(isFilled ? 'heart-full' : 'heart-empty');

      // 刚被扣掉的那颗心抖一下
      if (!isFilled && index === hp) {
        this.scene.tweens.add({
          targets: heart,
          scale: { from: 1.5, to: 1 },
          duration: 260,
          ease: 'Back.easeOut'
        });
      }
    });
  }

  /** 秒数 → "mm:ss" */
  formatTime(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  /**
   * 销毁 HUD。
   * 【关键】必须取消订阅，否则场景重开后会重复监听并报错。
   */
  destroy(fromScene) {
    EventBus.off(EVENT.SCORE_CHANGED, this.onScoreChanged, this);
    EventBus.off(EVENT.HP_CHANGED, this.onHpChanged, this);
    EventBus.off(EVENT.TIME_CHANGED, this.onTimeChanged, this);
    super.destroy(fromScene);
  }
}
