# assets —— 素材仓库

这个目录专门放"美术、音频、字体、数据文件"，和代码（src/）严格分开。
好处：以后换素材、外包美术、清理文件，都不会误伤代码。

```
assets/
├── images/        图片：角色、敌人、道具、背景、UI 切图
│   └── （以后放 png / jpg / webp）
├── audio/
│   ├── bgm/       背景音乐（通常体积大，尽量压缩成 .mp3）
│   └── sfx/       音效：拾取、受击、点击、爆炸……
├── fonts/         字体文件（.ttf / .woff2），一般项目用系统字体就够了
└── data/          策划数据（.json）：关卡表、对话、成就等
```

## 命名建议

统一用「小写 + 下划线」：`player_idle.png`、`sfx_pickup.mp3`。
不要用空格和中文，避免 URL 编码问题（服务器上很容易踩坑）。

## 怎么被加载

在 `src/scenes/PreloadScene.js` 的 `preload()` 里写：

```js
this.load.image('player', 'assets/images/player.png');
this.load.audio('sfx_pickup', 'assets/audio/sfx/pickup.mp3');
```

加载完成后，用 key（上面第一个参数）在游戏里引用它：

```js
this.add.image(100, 100, 'player');
```

> 提示：路径是相对 `index.html` 的，不是相对 js 文件的，别写错。
