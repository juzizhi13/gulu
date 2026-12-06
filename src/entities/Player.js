/**
 * Player.js —— 玩家角色（横板跑酷版）
 * ============================================================
 * 【它负责什么】
 *   1. 站着跑（横向不动，世界在动）
 *   2. 按跳跃键起飞，受重力落回地面
 *   3. 被撞时扣命、进入短暂无敌（闪烁）
 *   4. 命归零时进入"倒地"状态
 *
 * 【为什么不自己扣分、不自己判输赢】
 *   扣命：血量在 GameState 里，它一改就自动通知 HUD 刷新爱心。
 *   输赢：由场景决定（可能还要播放结算动画、切场景），实体不该管这些。
 *
 * 【操作】空格 / ↑ / W 起跳（三选一，玩家习惯不同）
 *
 * 【换成真实图片时怎么改】
 *   1. 在 PreloadScene 里加载图片，key 依然叫 'player'（或用 scene.load.image('player', ...)）
 *   2. 打开 src/config/balance.js，把 player.width / height 改成图片的真实像素尺寸
 *   3. 如果图片的"脚底"不在最下沿（比如留有透明边），微调下面的 body offset
 *   其余代码一行都不用动。
 */

import BaseEntity from './BaseEntity.js';
import { BALANCE } from '../config/balance.js';
import { GameState } from '../core/GameState.js';

export default class Player extends BaseEntity {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x 固定站位（balance.world.playerX）
   * @param {number} y 地面线（balance.world.groundY），脚底踩在这里
   */
  constructor(scene, x, y) {
    super(scene, x, y, 'player');

    const cfg = BALANCE.player;

    /* ---------- ① 锚点设在脚底 ---------- */
    // 这样 y 直接就是"脚站在地面线上"的位置，换图片也不用重新算坐标
    this.setOrigin(0.5, 1);

    /* ---------- ② 物理设置 ---------- */
    // 贴图已经是"最终显示尺寸"（124x120），所以这里直接用它的宽高算碰撞体，
    // 不用再考虑缩放，避免"视觉和碰撞对不上"的老问题。
    const texW = this.width;
    const texH = this.height;

    // 碰撞体比贴图窄（角色两侧是飘动的头发，不算"身体"），高度几乎占满
    const bodyW = Math.round(texW * 0.56);
    const bodyH = Math.round(texH * 0.94);

    this.body.setSize(bodyW, bodyH);
    // offset 是相对贴图左上角的偏移：水平居中，垂直贴底（脚踩地面）
    this.body.setOffset(Math.round((texW - bodyW) / 2), texH - bodyH);

    // 允许受重力影响，并单独给这个物体设置重力大小
    // （游戏全局重力是 0，因为跑酷只有玩家需要下落）
    this.body.setAllowGravity(true);
    this.body.setGravityY(cfg.gravity);

    /* ---------- ③ 状态标记 ---------- */
    this.alive = true;         // 是否还能操作
    this.onGround = false;     // 是否站在地面上（能否起跳）
    this.invincible = false;   // 是否处于受击无敌
    this.invincibleTimer = null;
    this.blinkTween = null;
    this.isJumping = false;

    /* ---------- ④ 跳跃按键 ---------- */
    const keyboard = scene.input.keyboard;
    this.keySpace = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyUp = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
  }

  /**
   * 每帧更新（由 GameScene 的 update 调用）
   * @param {number} _time
   * @param {number} _delta
   */
  updateEntity(_time, _delta) {
    if (!this.alive) return;

    /* ---------- ① 判断是否在地面 ---------- */
    // blocked.down：被下方物体挡住（踩在静态地面上就是这种情况）
    // touching.down：与下方物体接触（两种情况都算，容错更高）
    this.onGround = this.body.blocked.down || this.body.touching.down;

    /* ---------- ② 落地压扁动画 ---------- */
    if (this.onGround && this.isJumping) {
      this.isJumping = false;
      this.playSquash();          // 落地"啪"一下压扁
    }

    /* ---------- ③ 起跳 ---------- */
    // JustDown 只在"按下的那一帧"返回 true。
    // 用 isDown 的话，按住空格会一落地就自动连跳，手感很怪。
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      Phaser.Input.Keyboard.JustDown(this.keyUp) ||
      Phaser.Input.Keyboard.JustDown(this.keyW);

    if (jumpPressed && this.onGround) {
      this.jump();
    }

    /* ---------- ④ 掉出画面的保护 ---------- */
    // 正常情况下不可能发生，但万一地面碰撞出问题，别让玩家永远消失
    if (this.y > 2000) {
      this.setPosition(BALANCE.world.playerX, BALANCE.world.groundY - 100);
      this.setVelocityY(0);
    }
  }

  /** 起跳：给一个向上的初速度 */
  jump() {
    // 负数 = 向上（屏幕坐标 y 轴向下）
    this.setVelocityY(-BALANCE.player.jumpPower);
    this.isJumping = true;
    this.onGround = false;

    // 起跳瞬间纵向拉长，跳跃更有"发力感"
    this.sceneRef.tweens.add({
      targets: this,
      scaleX: 0.88,
      scaleY: 1.12,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut'
    });

    // 音效留了接口：等有 jump 音效资源时，在 AudioSystem 里就会响
    this.sceneRef.events.emit('player:jump');
  }

  /** 落地压扁：横向变胖、纵向变矮，然后摊回原状 */
  playSquash() {
    this.sceneRef.tweens.add({
      targets: this,
      scaleX: 1.18,
      scaleY: 0.82,
      duration: 80,
      yoyo: true,
      ease: 'Quad.easeOut'
    });
  }

  /**
   * 被撞：扣 1 条命，进入无敌，命归零则倒地
   * @param {number} [amount=1] 扣几条命
   * @returns {boolean} 这次撞击是否导致生命归零（调用方据此决定是否结算）
   */
  hurt(amount = 1) {
    // 无敌期间或已经倒地，不再扣血（这就是"3 条命不会被一次撞没"的关键）
    if (!this.alive || this.invincible) return false;

    // 改血量：GameState 会自动广播事件，HUD 的爱心立刻更新
    GameState.addHp(-amount);

    if (GameState.get('hp') <= 0) {
      // 先播倒地动画，再关物理。
      // 顺序反了的话 body 已被禁用，setVelocity 就不起作用，角色会"原地倒下"
      this.playTumble();
      this.setAlive(false);
      return true;
    }

    this.startInvincible();
    return false;
  }

  /** 进入无敌状态：闪烁 + 计时解除 */
  startInvincible() {
    this.invincible = true;

    // 闪烁提示"我现在是无敌的"，玩家不会以为自己莫名其妙没死
    this.blinkTween = this.sceneRef.tweens.add({
      targets: this,
      alpha: 0.25,
      duration: 90,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        if (this.active) this.setAlpha(1);
      }
    });

    // 到时间解除无敌
    this.invincibleTimer = this.sceneRef.time.delayedCall(BALANCE.player.invincibleMs, () => {
      this.invincible = false;
      if (this.active) this.setAlpha(1);
    });
  }

  /** 生命归零：停止操作，做一个摔倒的动画 */
  playTumble() {
    this.setVelocityX(0);
    this.setVelocityY(-320);          // 先弹起一下

    this.sceneRef.tweens.add({
      targets: this,
      angle: -110,                     // 往后倒
      duration: 520,
      ease: 'Quad.easeOut'
    });
  }

  /**
   * 设置是否可操作（游戏结束时调用）
   * @param {boolean} alive
   */
  setAlive(alive) {
    this.alive = alive;

    if (!alive) {
      // 死亡后关掉物理，避免尸体还在地上被障碍推着走
      if (this.body) this.body.enable = false;
    }
  }

  /**
   * 销毁前清理计时器和动画。
   * 如果不管，计时器到点时会去操作一个已经销毁的对象 → 报错。
   */
  destroySelf() {
    if (this.invincibleTimer) this.invincibleTimer.remove(false);
    if (this.blinkTween) this.blinkTween.stop();
    super.destroySelf();
  }
}
