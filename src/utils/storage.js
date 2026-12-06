/**
 * storage.js —— 本地存储工具（把数据存进浏览器）
 * ============================================================
 * 【作用】
 *   localStorage 可以永久保存少量文本数据，关掉浏览器也不会丢。
 *   我们用它存最高分、设置项。
 *
 * 【为什么要包一层 try/catch】
 *   1. 部分浏览器的"无痕模式"禁止写 localStorage，直接写会抛异常；
 *   2. 存的数据可能被用户手动改坏，读取时 JSON.parse 会报错。
 *   包一层后：出了任何问题都只打印警告、返回默认值，游戏永远不会因此崩溃。
 *   这是"健壮性"的基本功 —— 你的游戏不该因为一个存档读不出来就白屏。
 */

/**
 * 保存数据（自动转成 JSON 字符串）
 * @param {string} key   存储键名（建议用 config/constants.js 里的 STORAGE_KEY）
 * @param {*} value      任意可被 JSON 序列化的数据（数字、字符串、对象、数组）
 * @returns {boolean}    是否保存成功
 */
export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('[storage] 保存失败：', key, err);
    return false;
  }
}

/**
 * 读取数据
 * @param {string} key        存储键名
 * @param {*} defaultValue    读不到 / 数据损坏时返回的默认值
 * @returns {*}               解析后的数据
 */
export function loadJSON(key, defaultValue = null) {
  try {
    const raw = localStorage.getItem(key);
    // null 表示"从来没存过"，这时直接给默认值
    if (raw === null) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[storage] 读取失败，已使用默认值：', key, err);
    return defaultValue;
  }
}

/**
 * 删除某个键
 * @param {string} key 存储键名
 */
export function removeKey(key) {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.warn('[storage] 删除失败：', key, err);
  }
}
