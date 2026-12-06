/**
 * math.js —— 数学小工具
 * ============================================================
 * 【作用】
 *   把游戏里反复用到的数学操作封装成函数，名字一看就懂，
 *   避免每次写一长串 Math.xxx 还容易写错。
 *
 * 【怎么用】
 *   import { clamp, randomInt } from '../utils/math.js';
 *   const 血量 = clamp(12, 0, 10);   // → 10
 */

/**
 * 把数字限制在 [min, max] 范围内（超出就取边界值）
 * 例：clamp(15, 0, 10) → 10；clamp(-3, 0, 10) → 0
 * 用途：血量不能小于 0、音量不能超过 1
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * 线性插值：在 a 和 b 之间按比例 t (0~1) 取一个值
 * 例：lerp(0, 100, 0.25) → 25
 * 用途：让数值平滑过渡（做缓动、渐变）
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * 取 [min, max] 之间的随机整数（包含两端）
 * 例：randomInt(1, 6) 相当于掷骰子
 */
export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 取 [min, max) 之间的随机小数
 */
export function randomFloat(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * 从数组里随机挑一个元素
 * 例：pickOne(['剑', '盾', '药']) → '盾'
 */
export function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * 计算两点之间的直线距离
 * 用途：判断"玩家离道具够不够近"（吸附、范围伤害）
 */
export function distanceBetween(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 生成一个不重复的随机位置（用于随机刷道具）
 * @param {Object} area   { minX, maxX, minY, maxY } 可刷新的矩形区域
 * @returns {{x:number, y:number}}
 * 说明：这里只做"区域内随机"，不做防重叠；
 *       若以后道具很多需要避免挤在一起，可在此加入距离检测循环。
 */
export function randomPointIn(area) {
  return {
    x: randomFloat(area.minX, area.maxX),
    y: randomFloat(area.minY, area.maxY)
  };
}
