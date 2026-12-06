/**
 * textures.js —— 程序化贴图生成工具（"用代码画图"）
 * ============================================================
 * 【作用】
 *   Phaser 显示东西需要一个"贴图"(texture)。正常流程是从 assets/images 里加载图片。
 *   但在开发初期、或者还不会画素材时，我们可以用代码"画"出简单图形当贴图：
 *   方块、圆、圆角矩形…… 开发速度飞快，还不用等美术。
 *
 * 【原理】
 *   1. 创建一个不可见的 Graphics 画板（不在画面上显示）
 *   2. 在画板上画图形
 *   3. generateTexture(key, w, h)：把画板"拍成一张照片"存进贴图库
 *   4. 之后就能像普通图片一样使用：this.add.sprite(x, y, key)
 *
 * 【以后换成真图片怎么办】
 *   只要保持 key 不变（比如都叫 'player'），
 *   在 PreloadScene 里写 this.load.image('player', 'assets/images/player.png')，
 *   再把这里的生成代码注释掉即可，其他代码一行都不用改。
 */

/**
 * 生成一个实心（或圆角）矩形贴图
 * @param {Phaser.Scene} scene  当前场景（生成贴图需要用到场景的贴图管理器）
 * @param {string} key          贴图名字，游戏里靠这个名字引用它
 * @param {number} width        宽（像素）
 * @param {number} height       高（像素）
 * @param {number} fillColor    填充颜色（十六进制数字，如 0xff0000）
 * @param {number} [radius=0]   圆角半径，0 表示直角
 */
export function createRectTexture(scene, key, width, height, fillColor, radius = 0) {
  // 如果这个贴图已经存在，就不要重复生成（否则会报错覆盖）
  if (scene.textures.exists(key)) return;

  // make.graphics 创建画板；add:false 表示"不要加到显示列表"，纯当画布用
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  g.fillStyle(fillColor, 1); // 设置填充色，1 = 完全不透明

  if (radius > 0) {
    g.fillRoundedRect(0, 0, width, height, radius); // 圆角矩形
  } else {
    g.fillRect(0, 0, width, height);                // 直角矩形
  }

  // 拍成照片存进贴图库
  g.generateTexture(key, width, height);
  g.destroy(); // 画板用完即毁，释放内存
}

/**
 * 生成一个圆形贴图（常用于玩家、道具）
 * @param {Phaser.Scene} scene
 * @param {string} key     贴图名
 * @param {number} radius  半径
 * @param {number} fillColor
 */
export function createCircleTexture(scene, key, radius, fillColor) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(fillColor, 1);
  // 圆心放在 (radius, radius)，这样贴图正好填满整个正方形
  g.fillCircle(radius, radius, radius);
  g.generateTexture(key, radius * 2, radius * 2);
  g.destroy();
}

/**
 * 生成一个"描边空白框"贴图（用来做 UI 面板、按钮底色）
 * @param {Phaser.Scene} scene
 * @param {string} key
 * @param {number} width
 * @param {number} height
 * @param {number} fillColor     内部填充色
 * @param {number} borderColor   边框颜色
 * @param {number} [borderWidth=2]
 * @param {number} [radius=12]   圆角
 */
export function createPanelTexture(scene, key, width, height, fillColor, borderColor, borderWidth = 2, radius = 12) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // 先画填充
  g.fillStyle(fillColor, 1);
  g.fillRoundedRect(0, 0, width, height, radius);

  // 再画描边（strokeRoundedRect 的线画在中间，所以稍微内缩一点，避免被裁掉）
  if (borderWidth > 0) {
    g.lineStyle(borderWidth, borderColor, 1);
    const inset = borderWidth / 2;
    g.strokeRoundedRect(inset, inset, width - borderWidth, height - borderWidth, radius);
  }

  g.generateTexture(key, width, height);
  g.destroy();
}

/**
 * 生成一个四角星（用于"星星"收集物）
 * @param {Phaser.Scene} scene
 * @param {string} key
 * @param {number} radius 外接半径
 * @param {number} fillColor
 */
export function createStarTexture(scene, key, radius, fillColor) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const cx = radius;
  const cy = radius;
  const inner = radius * 0.45; // 内圈半径，越小星角越尖

  // 4 个外角 + 4 个内角，交替连接成星形
  const points = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (Math.PI / 4) * i - Math.PI / 2; // 从正上方开始
    points.push(new Phaser.Geom.Point(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r));
  }

  g.fillStyle(fillColor, 1);
  g.fillPoints(points, true);
  g.generateTexture(key, radius * 2, radius * 2);
  g.destroy();
}

/**
 * 生成一个 1x1 的纯白像素贴图。
 * 用途：需要"任意颜色、任意大小纯色块"时，拿它当底图再 setTint / setScale，
 *      比每次都新建一张贴图省资源。
 */
export function createWhitePixel(scene, key = 'white-pixel') {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0xffffff, 1);
  g.fillRect(0, 0, 1, 1);
  g.generateTexture(key, 1, 1);
  g.destroy();
}

/**
 * 生成一个椭圆贴图（用来做角色脚下的阴影）
 * @param {Phaser.Scene} scene
 * @param {string} key
 * @param {number} width  椭圆宽
 * @param {number} height 椭圆高
 * @param {number} color  颜色
 * @param {number} alpha  透明度 0~1
 */
export function createEllipseTexture(scene, key, width, height, color, alpha = 1) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(color, alpha);
  g.fillEllipse(width / 2, height / 2, width, height);
  g.generateTexture(key, width, height);
  g.destroy();
}

/**
 * 生成一颗爱心贴图（给"生命值"用）
 * ============================================================
 * 【为什么不用文字 "♥"】
 *   爱心符号 ♥ 依赖字体支持，在某些系统/浏览器里会显示成空白或方框，
 *   玩家就看不到自己还剩几条命了。用图形画出来永远不会有这个问题。
 *
 * 【画法】爱心 = 左边一个圆 + 右边一个圆 + 下面一个三角形
 * @param {Phaser.Scene} scene
 * @param {string} key     贴图名，如 'heart-full' / 'heart-empty'
 * @param {number} [size=22] 爱心边长
 * @param {number} color   颜色（十六进制数字）
 */
export function createHeartTexture(scene, key, size, color) {
  if (scene.textures.exists(key)) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const w = size;
  const h = size;
  const r = size * 0.28;          // 两个"肩膀圆"的半径
  const cy = size * 0.3;          // 肩圆的圆心高度

  g.fillStyle(color, 1);

  // 两个肩圆
  g.fillCircle(size * 0.27, cy, r);
  g.fillCircle(size * 0.73, cy, r);

  // 下方的三角形（底线 + 底部尖角）
  g.fillTriangle(
    size * 0.06, size * 0.42,   // 左下
    size * 0.94, size * 0.42,   // 右下
    size * 0.5, size * 0.95     // 底部尖角
  );

  g.generateTexture(key, w, h);
  g.destroy();
}
