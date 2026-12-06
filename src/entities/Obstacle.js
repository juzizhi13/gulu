/**
 * Obstacle.js —— 障碍物（仙人掌 / 石块 / 高柱…）
 * ============================================================
 * 【它负责什么】
 *   只做三件事：贴着地面站好、按当前速度往左移动、跑出屏幕后销毁自己。
 *   它不知道玩家有几条命，也不知道撞了会怎样 —— 那是场景的事。
 *
 * 【为什么 y 用"底部对齐"】
 *   地面线是固定的（balance.world.groundY）。
 *   如果把 y 设成中心点，每种障碍高度不同，就得为每种高度单独算偏移量，
 *   很容易算错导致"障碍飘在空中"或"陷进地里"。
 *   设成 origin(0.5, 1) 后，y 直接就是"脚底位置"，永远踩在地面线上。
 */

import BaseEntity from './BaseEntity.js';

export default class Obstacle extends BaseEntity {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x 横坐标（一般在屏幕右侧外）
   * @param {number} y 地面的 y 坐标（障碍底部贴着它）
   * @param {Object} type 障碍配置，来自 balance.js 的 obstacles 数组
   */
  constructor(scene, x, y, type) {
    super(scene, x, y, type.texture);

    this.typeId = type.id;

    // ① 锚点设在底部中间：y 就是"脚底"
    this.setOrigin(0.5, 1);

    // ② 碰撞体：比贴图略小一圈，判定更"宽容"，玩家不会觉得"明明没碰到却死了"
    this.body.setSize(type.width, type.height);

    // 碰撞体要对齐到贴图的"底部中间"。
    // offset 是相对贴图左上角算的，所以：
    //   水平：(贴图宽 - 碰撞宽) / 2
    //   垂直：贴图高 - 碰撞高（让它贴着底部）
    const frameWidth = this.width;
    const frameHeight = this.height;
    this.body.setOffset(
      (frameWidth - type.width) / 2,
      frameHeight - type.height
    );

    // ③ 障碍不受重力，也不会被推动（不然玩家一撞就把它顶飞了）
    this.body.setAllowGravity(false);
    this.setImmovable(true);

    // ④ 立刻根据当前速度开始向左移动（场景里每帧还会再同步一次速度）
    this.setVelocityX(-scene.runSpeed || 0);
  }

  /**
   * 设置世界滚动速度（场景每帧调用，速度变化时障碍要立刻跟上）
   * @param {number} speed 像素/秒（正数，内部转成向左的负速度）
   */
  setWorldSpeed(speed) {
    if (!this.body) return;
    this.setVelocityX(-speed);
  }

  /**
   * 每帧逻辑：跑出屏幕左边就销毁
   * 不销毁的话，玩 5 分钟会攒下上百个看不见的障碍，越来越卡。
   */
  updateEntity(_time, _delta) {
    if (this.x < -120) {
      this.destroySelf();
    }
  }
}
