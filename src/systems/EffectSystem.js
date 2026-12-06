/**
 * EffectSystem.js —— 特效系统（镜头震动、闪光、飘字、粒子）
 * ============================================================
 * 【作用】
 *   把"让画面有反馈感"的小特效集中管理。
 *   为什么不写在玩家/道具类里？因为特效会被到处调用，
 *   集中在一起才能保证风格统一，也方便一键调强弱（改 balance.js 里的 fx）。
 *
 * 【设计：全是纯函数】
 *   每个特效都是一个独立函数，传入 scene 就能用，不需要 new 一个对象。
 *   这种写法最简单，也最容易复用。
 *
 * 【用法】
 *   import { shakeCamera, floatText, burst } from '../systems/EffectSystem.js';
 *   shakeCamera(this);                                     // 震一下
 *   floatText(this, 100, 200, '+10', { color: '#ffd166' }); // 飘一个 +10
 *   burst(this, 100, 200, 0xffd166);                        // 爆一圈粒子
 */

import { BALANCE } from '../config/balance.js';
import { FONT, DEPTH } from '../config/constants.js';

/**
 * 镜头震动（打击感的关键）
 * @param {Phaser.Scene} scene
 * @param {number} [intensity] 震动幅度，越大越晃（建议 0.002 ~ 0.02）
 * @param {number} [duration]  持续毫秒
 */
export function shakeCamera(
  scene,
  intensity = BALANCE.fx.shakeIntensity,
  duration = BALANCE.fx.shakeDuration
) {
  scene.cameras.main.shake(duration, intensity);
}

/**
 * 全屏闪光（受伤、爆炸时用）
 * @param {Phaser.Scene} scene
 * @param {number} [r=255] 红
 * @param {number} [g=255] 绿
 * @param {number} [b=255] 蓝
 * @param {number} [duration] 毫秒
 */
export function flashCamera(scene, r = 255, g = 255, b = 255, duration = BALANCE.fx.flashDuration) {
  scene.cameras.main.flash(duration, r, g, b);
}

/**
 * 飘字特效：在指定位置冒出一行字，向上飘并淡出
 * @param {Phaser.Scene} scene
 * @param {number} x
 * @param {number} y
 * @param {string} content           要显示的文字，例如 '+10'
 * @param {Object} [options]
 * @param {string} [options.color='#ffd166'] 文字颜色（字符串形式）
 * @param {number} [options.fontSize=22]
 * @param {number} [options.rise=44]  向上飘多少像素
 * @param {number} [options.duration=700]
 */
export function floatText(scene, x, y, content, options = {}) {
  const {
    color = '#ffd166',
    fontSize = 22,
    rise = 44,
    duration = 700
  } = options;

  const text = scene.add
    .text(x, y, content, {
      fontFamily: FONT.FAMILY,
      fontSize: `${fontSize}px`,
      color: color,
      fontStyle: 'bold'
    })
    .setOrigin(0.5)
    .setDepth(DEPTH.FX);

  scene.tweens.add({
    targets: text,
    y: y - rise,
    alpha: 0,
    duration: duration,
    ease: 'Quad.easeOut',
    onComplete: () => text.destroy() // 动画结束必须销毁，否则文字会越积越多
  });
}

/**
 * 粒子爆开效果
 * @param {Phaser.Scene} scene
 * @param {number} x
 * @param {number} y
 * @param {number} [color=0xffffff] 粒子颜色
 * @param {number} [count=12]       粒子数量
 */
export function burst(scene, x, y, color = 0xffffff, count = 12) {
  // Phaser 3.60+ 的粒子写法：add.particles(横坐标, 纵坐标, 用的贴图, 配置)
  // 这里用 1x1 白点贴图，靠 tint 染成想要的颜色，省资源
  const emitter = scene.add.particles(x, y, 'white-pixel', {
    speed: { min: 40, max: 180 },     // 飞散速度范围
    angle: { min: 0, max: 360 },      // 往 360 度各个方向飞
    scale: { start: 0.5, end: 0 },    // 从大到小（1x1 像素放大 0.5 倍）
    lifespan: 420,                    // 每个粒子活 420 毫秒
    quantity: count,                  // 一次喷几个
    tint: color,                      // 染色
    blendMode: 'ADD',                 // 叠加发光效果
    emitting: false                   // 不自动喷，由下面的 explode 手动触发
  });

  emitter.setDepth(DEPTH.FX);
  emitter.explode(count);

  // 粒子喷完就销毁发射器，避免残留对象
  scene.time.delayedCall(600, () => {
    if (emitter && emitter.active) emitter.destroy();
  });
}

/**
 * 物体"弹一下"的缩放动画（拾取、升级时用）
 * @param {Phaser.Scene} scene
 * @param {Phaser.GameObjects.GameObject} target 目标物体
 * @param {number} [peak=1.25] 弹到多大
 * @param {number} [duration=160]
 */
export function popScale(scene, target, peak = 1.25, duration = 160) {
  scene.tweens.add({
    targets: target,
    scale: { from: peak, to: 1 },
    duration: duration,
    ease: 'Back.easeOut'
  });
}
