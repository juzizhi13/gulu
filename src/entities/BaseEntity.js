/**
 * BaseEntity.js —— 所有"游戏角色/物件"的公共基类
 * ============================================================
 * 【作用】
 *   玩家、敌人、子弹、道具……它们有大量共同点：
 *     都要显示在画面上、都要参与碰撞、都要能在结束时销毁。
 *   所以先把这些共同点写进一个"父类"，子类继承后自动拥有，
 *   不用每个文件都重复写一遍。这就是"继承"的意义。
 *
 * 【继承关系图】
 *               Phaser.Physics.Arcade.Sprite   (Phaser 自带的会动会碰的图片)
 *                          ↑
 *                     BaseEntity                (我们自己的公共父类：加了统一初始化/销毁)
 *                    ↗    ↑    ↑    ↖
 *              Player  Enemy Bullet  Item
 *
 * 【新手提示】
 *   "继承"= 子类白拿父类的功能，还能加自己的功能。
 *   子类里想用父类的方法，写 super.xxx()。
 */

import { DEPTH } from '../config/constants.js';

export default class BaseEntity extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene      所属场景
   * @param {number} x                初始横坐标
   * @param {number} y                初始纵坐标
   * @param {string} textureKey       用哪张贴图（贴图名）
   */
  constructor(scene, x, y, textureKey) {
    // super() 必须第一行调用：这是"让父类先把基础部件造好"
    super(scene, x, y, textureKey);

    // ① 加入场景的"显示列表"，否则画不出来
    scene.add.existing(this);

    // ② 加入物理系统，this.body 才会存在（才能被撞、能设速度）
    scene.physics.add.existing(this);

    // ③ 统一放进 ENTITY 渲染层，避免被背景盖住
    this.setDepth(DEPTH.ENTITY);

    // ④ 保存场景引用，方便子类里用 this.scene.add.xxx 创建特效
    this.sceneRef = scene;

    // ⑤ 子类通常会覆盖它来实现自己的每帧逻辑
    this.isDead = false;
  }

  /**
   * 每帧逻辑（由场景的 update 主动调用）
   * 参数带下划线开头是约定：表示"这个参数在父类里暂时用不到"，
   * 子类重写时再取用。
   */
  updateEntity(_time, _delta) {
    // 默认什么都不做，子类按需重写
  }

  /**
   * 扣血并处理死亡
   * @param {number} amount 扣多少
   * @returns {boolean} 这次扣血后是否死亡
   */
  takeDamage(amount) {
    if (this.isDead) return false;

    this.hp = (this.hp ?? 1) - amount;

    // 受击闪白 100 毫秒，让玩家有反馈感
    this.sceneRef.tweens.add({
      targets: this,
      alpha: 0.35,
      duration: 60,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        if (this.active) this.setAlpha(1);
      }
    });

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  /**
   * 死亡处理：先标记、关掉物理、播放一点缩放消失动画，再真正删除。
   * 注意：对象销毁后不能再访问它的 body / scene，否则会报错，
   *       所以这里统一走"先禁用、再延后销毁"的安全流程。
   */
  die() {
    if (this.isDead) return;
    this.isDead = true;

    if (this.body) {
      this.body.enable = false;   // 不再参与碰撞
    }

    this.sceneRef.tweens.add({
      targets: this,
      scale: 0,
      alpha: 0,
      duration: 140,
      ease: 'Back.easeIn',
      onComplete: () => this.destroySelf()
    });
  }

  /**
   * 安全销毁：从场景中彻底移除。
   * 所有删除对象的地方都应该走这个方法，避免"销毁了还在用"的报错。
   */
  destroySelf() {
    if (this.scene) {
      this.destroy();
    }
  }
}
