# Kiwi Christmas Tree · 点亮这一夜

A gesture-controlled 3D Christmas tree that runs in the browser. Snap your fingers, stir the air, wave or make a heart with your hands, and the snowy night answers.

一棵在浏览器里用手势点亮的 3D 圣诞树。打个响指、用食指画圈、挥挥手、双手比心，雪夜就会回应你。

![Kiwi Christmas Tree](docs/screenshot.png)

## Play · 怎么玩

- **Online 在线版**: open this repo's GitHub Pages link.
- **Offline 本地版**: download `index.html` and double-click it (internet needed for three.js and MediaPipe).
  下载 `index.html` 双击即可（需要联网加载 three.js 和 MediaPipe）。

Allow camera access when asked. No camera? Click the buttons or press **1 – 4**. The page switches between 中文 and English from the top-right button.
允许摄像头后用手势玩；没有摄像头就点按钮或按 **1 – 4**。右上角可以切换中文 / English。

| Key | Gesture 手势 | Effect 效果 |
|---|---|---|
| 1 | Snap your fingers 打响指 | Lights on / off 开关灯串 |
| 2 | Index finger up, draw a small circle 食指朝上画圈 | The ribbon lights up 丝带亮起 |
| 3 | Wave an open hand 张开手挥一挥 | Snow 下雪 |
| 4 | Two-hand heart 双手比心 | Hearts rise 爱心往上喷 |

Camera frames stay in your browser and are never uploaded.
摄像头画面只在浏览器里处理，不会上传。

## Send it as a card · 当贺卡送出去

Open **Send this tree to someone**, add a name and a short wish, and copy the link. Whoever opens it first sees a sealed Christmas card (the cover is picked at random), taps the tag to open it and read your wish, then lights up the tree.
在「把这棵树送给谁」里填名字和一句祝福，复制链接发出去。对方打开先看到一张合着的圣诞贺卡（封面随机），点吊牌拆开看祝福，再去点亮圣诞树。

## Made by · 制作

Directed by the repo owner, built with two AI collaborators:
**Nolan** (OpenAI Codex) modelled the scene and wrote the code; **霁澜 Zale** (Claude) tested, reviewed and chased bugs.

方向和审美由仓库作者把关；Nolan 负责建模和写代码，霁澜负责复测和找 bug。

Scene modelled in Blender, rendered in the browser with [three.js](https://threejs.org), hand tracking by [MediaPipe](https://github.com/google-ai-edge/mediapipe).

Inspired by Xiaohongshu creator @叫我lettergen啦 and her [christmas-tree-web](https://github.com/viviannnl/christmas-tree-web).
灵感来自小红书博主 @叫我lettergen啦 的可交互圣诞树教程。

## License

MIT
