/**
 * DifficultySystem.js —— 难度系统（速度曲线 + 里程累计）
 * ============================================================
 * 【它负责什么】
 *   跑酷游戏里，"越来越难"是靠一个东西实现的：速度越来越快。
 *   这个文件就是那条速度曲线，另外顺手记下你跑了多远（用来算分）。
 *
 * 【为什么单独抽出来】
 *   速度牵扯到三处：障碍滚动的速度、背景滚动的速度、刷怪的时间间隔。
 *   如果每处各自算一遍，迟早出现"障碍比背景快"的穿帮画面。
 *   统一在这里算，所有人都来问它"现在多快"，永远一致。
 *
 * 【为什么不用 Phaser 的 Timer】
 *   我们用的是"每帧累加"的方式（传进来 delta 毫秒），
 *   好处是暂停时 delta 不再传入，速度自然冻结，不用手动停表。
 */

import { BALANCE } from '../config/balance.js';
import { lerp } from '../utils/math.js';

export default class DifficultySystem {
  constructor() {
    this.reset();
  }

  /** 重置到开局状态（新一局 / 重新开始时必须调用） */
  reset() {
    this.speed = BALANCE.world.baseSpeed;  // 当前滚动速度（像素/秒）
    this.distance = 0;                     // 累计跑了多少像素
    this.elapsed = 0;                      // 本局进行了多少秒
  }

  /**
   * 每帧更新
   * @param {number} delta 距上一帧的毫秒数（Phaser 的 update 会给）
   * @returns {number} 当前速度，调用方拿去用，省得再取一次
   */
  update(delta) {
    // 毫秒转秒：60fps 时 delta 约 16.7，除以 1000 就是 0.0167 秒
    const dt = delta / 1000;

    this.elapsed += dt;

    // 里程 = 速度 × 时间（这一帧跑了多远，累加进去）
    this.distance += this.speed * dt;

    // 逐渐加速，但不超过上限
    this.speed = Math.min(
      BALANCE.world.maxSpeed,
      this.speed + BALANCE.world.acceleration * dt
    );

    return this.speed;
  }

  /**
   * 难度进度：0 = 刚开局，1 = 已经到最高速
   * 刷怪间隔会用它做插值（开头松、后面紧）
   */
  get progress() {
    const { baseSpeed, maxSpeed } = BALANCE.world;
    if (maxSpeed <= baseSpeed) return 1;
    return Phaser.Math.Clamp((this.speed - baseSpeed) / (maxSpeed - baseSpeed), 0, 1);
  }

  /**
   * 当前分数：每跑 pixelsPerScore 像素得 1 分
   * 想改成"按秒计分"或"每过一个障碍加分"，只改这个方法即可
   */
  get score() {
    return Math.floor(this.distance / BALANCE.world.pixelsPerScore);
  }

  /**
   * 按进度在两个值之间插值（给刷怪间隔用）
   * @param {number} from 进度 0 时的值
   * @param {number} to   进度 1 时的值
   */
  lerpByProgress(from, to) {
    return lerp(from, to, this.progress);
  }
}
