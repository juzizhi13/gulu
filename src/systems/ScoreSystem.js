/**
 * ScoreSystem.js —— 数值系统（分数结算的唯一入口）
 * ============================================================
 * 【作用】
 *   所有"加分"都必须经过这里，不允许别处直接改分数。
 *   这样以后要加"连击倍率"、"关卡加成"、"扣分机制"，
 *   只需要改这一个文件，游戏里所有加分都会自动生效。
 *
 * 【它在这一层做了什么】
 *   1. 调 GameState 改数据（GameState 会广播事件，HUD 自动刷新）
 *   2. 顺便播放飘字特效（让玩家看见"我加分了"）
 *
 * 【为什么不让 Item 自己加分】
 *   道具回答"我值多少分"，系统回答"这局分数怎么算"。
 *   职责分开后，同一套加分规则可以套用到任何玩法上。
 *
 * 【用法】
 *   const score = new ScoreSystem(scene);
 *   score.add(10, x, y);          // 加 10 分，并在 (x,y) 飘出 "+10"
 *   score.add(-5);                // 扣分也可以
 */

import { GameState } from '../core/GameState.js';
import { floatText, popScale } from './EffectSystem.js';
import { EVENT } from '../config/constants.js';
import { EventBus } from '../core/EventBus.js';

export default class ScoreSystem {
  /**
   * @param {Phaser.Scene} scene 当前场景（用于播放特效）
   */
  constructor(scene) {
    this.scene = scene;

    /**
     * 连击倍率：连击越多分数越高。
     * 目前固定为 1（不连击），等玩法确定后可以打开这个机制。
     */
    this.multiplier = 1;
  }

  /**
   * 加分
   * @param {number} amount      基础分值（可正可负）
   * @param {number} [x]         飘字出现的横坐标（不传就不飘字）
   * @param {number} [y]         飘字出现的纵坐标
   * @param {Object} [options]
   * @param {string} [options.color] 飘字颜色
   */
  add(amount, x, y, options = {}) {
    // 应用倍率并取整（分数最好都是整数，显示更干净）
    const finalAmount = Math.round(amount * this.multiplier);

    // ① 改数据（会自动广播 SCORE_CHANGED，HUD 随之刷新）
    GameState.addScore(finalAmount);

    // ② 视觉反馈：飘字
    if (typeof x === 'number' && typeof y === 'number') {
      const text = finalAmount > 0 ? `+${finalAmount}` : `${finalAmount}`;
      floatText(this.scene, x, y, text, {
        color: options.color || (finalAmount > 0 ? '#ffd166' : '#ef476f')
      });
    }

    // ③ 广播"有分数变化"，方便以后接成就、音效等
    EventBus.emit(EVENT.ITEM_COLLECTED, { amount: finalAmount });

    return finalAmount;
  }

  /**
   * 设置连击倍率（以后做连击玩法时用）
   * @param {number} value 例如 1.5 表示 1.5 倍
   */
  setMultiplier(value) {
    this.multiplier = Math.max(1, value);
  }

  /** 重置倍率（新一局时调用） */
  reset() {
    this.multiplier = 1;
  }

  /**
   * 让某个物体弹一下（配合加分使用，属于"分数反馈"的一部分）
   * @param {Phaser.GameObjects.GameObject} target
   */
  pop(target) {
    popScale(this.scene, target);
  }
}
