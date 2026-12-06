/**
 * Spawner.js —— 障碍生成器
 * ============================================================
 * 【它负责什么】
 *   决定"什么时候、在右边什么位置、刷哪种障碍"。
 *   它不负责移动障碍（那是障碍自己的事），也不负责判定碰撞（那是场景的事）。
 *
 * 【核心算法：按时间间隔刷怪】
 *   1. 先定一个"间隔秒数"（比如 1.6 秒）
 *   2. 换算成像素：间距 = 速度 × 秒数
 *      → 速度越快，两个障碍之间的实际距离越远，但"时间"不变，永远跳得过去
 *   3. 计时器走完就刷一个，然后重新随机下一个间隔
 *
 *   如果直接按"固定像素间距"刷，高速时会出现必死局面：
 *   跳跃滞空 0.7 秒，速度 900 时你已经往前飞了 630 像素，
 *   而障碍只隔 300 像素 → 落地就撞，无解。
 *
 * 【难度怎么提升】
 *   速度变快 → 障碍从屏幕右边到玩家面前的时间变短 → 反应窗口变小。
 *   同时间隔的下限也会随进度略微收紧（但不会低于 0.9 秒）。
 *
 * 【用法】
 *   const spawner = new Spawner(scene, this.obstacles);
 *   spawner.update(delta, speed, progress);   // 每帧调用
 *   spawner.reset();                          // 新一局时重置
 */

import { BALANCE } from '../config/balance.js';
import { GAME, DEPTH } from '../config/constants.js';
import Obstacle from '../entities/Obstacle.js';
import { randomFloat } from '../utils/math.js';

export default class Spawner {
  /**
   * @param {Phaser.Scene} scene          场景（创建障碍需要它）
   * @param {Phaser.Physics.Arcade.Group} obstacleGroup 障碍所在的物理组
   */
  constructor(scene, obstacleGroup) {
    this.scene = scene;
    this.group = obstacleGroup;
    this.timerMs = 0;   // 距离下一个障碍还要等多少毫秒

    this.reset();
  }

  /** 重置计时（新一局调用） */
  reset() {
    this.timerMs = BALANCE.spawn.firstDelayMs;
  }

  /**
   * 每帧更新：到点就刷一个障碍
   * @param {number} delta     帧间隔毫秒
   * @param {number} speed     当前滚动速度（像素/秒）
   * @param {number} progress  难度进度 0~1
   */
  update(delta, speed, progress) {
    this.timerMs -= delta;

    // 还没到时间就什么都不做
    if (this.timerMs > 0) return;

    // ① 造一个障碍
    this.spawn(speed);

    // ② 安排下一个间隔
    this.timerMs = this.nextGapMs(speed, progress);
  }

  /**
   * 计算下一个障碍要等多久（毫秒）
   * @param {number} speed
   * @param {number} progress
   */
  nextGapMs(speed, progress) {
    const cfg = BALANCE.spawn;

    // 间隔秒数的上下限，随难度从"低速档"插值到"满速档"
    const minSec = Phaser.Math.Linear(cfg.gapTimeMin, cfg.gapTimeMinAtMax, progress);
    const maxSec = Phaser.Math.Linear(cfg.gapTimeMax, cfg.gapTimeMaxAtMax, progress);

    // 在上下限之间随机，避免节奏完全机械
    const gapSec = randomFloat(minSec, maxSec);

    // 秒 → 毫秒。注意：这里没有乘速度！
    // 因为"等多久"本身就是按时间算的，速度只影响障碍在这段时间里走了多远。
    void speed;

    return gapSec * 1000;
  }

  /**
   * 在屏幕右侧外面生成一个障碍
   * @param {number} speed 当前速度，交给障碍让它立刻开始滚动
   */
  spawn(speed) {
    const type = this.pickType();
    const cfg = BALANCE.world;

    // x 放在屏幕右边缘之外，y 贴着地面（用底部对齐，见 Obstacle 里的 origin 设置）
    const x = GAME.WIDTH + BALANCE.spawn.spawnMargin;
    const y = cfg.groundY;

    const obstacle = new Obstacle(this.scene, x, y, type);

    // 加入物理组（这样场景只要对"整个组"做一次碰撞检测就够了）
    this.group.add(obstacle);

    // 立刻给它速度，否则它会停在屏幕外不动
    obstacle.setWorldSpeed(speed);

    // 层级设为 ENTITY，和玩家同层（谁在上谁在下无所谓，都不透明）
    obstacle.setDepth(DEPTH.ENTITY);

    return obstacle;
  }

  /**
   * 按权重随机挑一种障碍
   * 例：small 权重 5、tall 3、wide 2 → 总共 10 份，
   *     抽到 0~4 是 small（50%），5~7 是 tall（30%），8~9 是 wide（20%）
   */
  pickType() {
    const list = BALANCE.obstacles;

    // 先算总权重
    const totalWeight = list.reduce((sum, item) => sum + item.weight, 0);

    // 在 [0, 总权重) 里随机取一个数
    let roll = randomFloat(0, totalWeight);

    // 从前往后减，减到负数就说明落在这一档
    for (const item of list) {
      roll -= item.weight;
      if (roll <= 0) return item;
    }

    // 理论上不会走到这里（防止浮点误差），兜底返回第一个
    return list[0];
  }
}
