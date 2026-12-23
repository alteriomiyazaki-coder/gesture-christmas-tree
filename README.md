# Grand Luxury Tree · 手势控制 3D 圣诞树

基于 **Three.js + UnrealBloom + MediaPipe HandLandmarker + Web Audio** 实现的豪华交互式 3D 圣诞树网页应用。

**在线体验：** https://alteriomiyazaki-coder.github.io/gesture-christmas-tree/ （打开后点 `ENABLE GESTURE` 允许摄像头即可用手势控制）

## 启动方式

由于浏览器的摄像头权限与 ES Modules 需要 HTTP/localhost 环境，请在项目目录下启动本地服务器：

```bash
python3 -m http.server 8765
```

然后在浏览器访问：<http://localhost:8765>

## 功能与手势说明

1. **开启手势控制**：点击右上角 `ENABLE GESTURE` 允许摄像头权限，左下角会显示实时手势追踪画面。
   - **✊ 握拳（Fist）**：所有粒子、礼盒、彩灯与照片聚拢成 3D 圣诞树。
   - **🖐️ 张开手掌（Open Palm）**：圣诞树散开成漂浮星云，**移动手掌可实时旋转视角**。
   - **🤏 捏合（Pinch）**：将照片放大至屏幕中央特写，**捏合状态下左右挥手**（或比耶 `✌️`）可切换下一张照片。
2. **上传自己的照片**：点击右上角 `UPLOAD PHOTOS`，或直接将多张图片拖拽到页面中即可替换并挂上圣诞树。
3. **圣诞八音盒**：点击左下角 `♪` 按钮播放/暂停内置合成八音盒音乐，可在 *We Wish You* 与 *Jingle Bells* 之间切换。
4. **鼠标 / 快捷键**：
   - 拖拽旋转视角、滚轮缩放、直接点击树上的任意照片即可特写放大。
   - `1` / `2` / `3` 切换模式，`←` / `→` 切换照片，`Space` 开关音乐，`H` 隐藏/显示界面。
