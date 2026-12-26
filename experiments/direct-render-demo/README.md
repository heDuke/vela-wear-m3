# M3 直渲实验 Demo · `Settings`（`com.velam3.exp`）

独立于主库与主 Demo 的 Xiaomi Vela 圆屏（`466×466` / `233dp × 233dp`）零 UI PNG 实验项目。当前版本（`0.2.0` / `versionCode 13`）为官方 **M3 Wear OS Apps Design Kit `List-Buttons`（`Settings`）** 单页 1:1 复原版，已完成 `vela-pre-4.0`（`emulator-5554` / gRPC `8554`）模拟器实测验证。

- **包名**：`com.velam3.exp`（应用名：`M3直渲`），可与主 Demo `com.velam3.demo` 共存安装。
- **设备范围**：仅适配 `round`（`466×466`, `k=2.0`），仅输出 `round` 的 `debug`（37.0 KB / 37,839 B）与 `release`（33.2 KB / 34,030 B）包。
- **素材策略**：仅保留 `manifest.json` 必需的启动图标 `/common/logo.png`；页面零 `<image>` 标签、零 UI PNG。
- **字体策略**：构建时由 [fetch-probe-fonts.js](fetch-probe-fonts.js) 下载精简子集并缓存到已被 `.gitignore` 忽略的 `out/exp-direct-render/cache/`（**不随 Git 提交**）：
  - `exp_roboto_600.ttf`（6,644 B）：Roboto SemiBold 600 标题 / 时钟子集（OFL-1.1）
  - `exp_roboto_500.ttf`（12,824 B）：Roboto Medium 500（OFL-1.1 字符子集）
  - `exp_symbols.ttf`（4,408 B）：Material Symbols Rounded 6 图标子集（Apache-2.0：`wifi` / `watch_vibration` / `location_on` / `person` / `music_note` / `error`）
- **输出隔离**：生成源码、RPK、Chrome 设计预览与实拍对比图全部写入 `out/exp-direct-render/`。

## 复原内容（`pages/index`）

- 顶部弯曲 `TimeText`（Roboto SemiBold 600 `15dp`，`#CCCCCC`，收紧字距 `[0.56, 0.56, 0.28, 0.56, 0.56]`，实时时钟）
- 零 PNG 顶部渐隐遮罩：12 层 `4px` 余弦缓出 `rgba(0,0,0,a)` 纯 `div`（`0..74px`，`1.00 → 0.95 → ... → 0.03`）
- 右侧零 PNG 弯曲 `ScrollIndicator`：父容器裁剪 `458×458px` `border-width: 12px` 真圆弧轨道（`#333333`）+ 2 个正置 `12×12px` 圆端帽 + `3dp` 黑色间隙胶囊 + `#CCCCCC` 滑块胶囊（`thumbFrac=0.28`，窄热区不挡滑动）
- `TransformingLazyColumn`（接入 `geom.js` `ResponsiveTransformationSpec`，`Hdp=233`）
- 10 行内容严格对应 Design Kit（`Settings`/`Permissions` 采用 `TitleMedium` `32px/36px`、`14dp` 按钮内边距、`44px` 图标、`6dp` 间距、`LabelSmall` 次级文字 `Roboto 500` `26px/32px`、`Confirm` 采用 `EdgeButtonShape` **零重叠真半椭圆**与 **57 帧预分配延伸形变 LUT**（`EB_FRAMES`，`h: 8→112px` / `w: ~88→280px` / `r: 4→40px` / `ry: 4→72px`）：以底部 `3dp`（`y=460px`）为锚点随可用空间实时动态调整 `.eb-top-clip`/`.eb-top`/`.eb-clip`/`.eb-arc` 的宽高与 `scaleX`/`scaleY`，始终与 `Cancel` 保持间距不遮挡，容器先淡入（`8..60px`）、文字滞后淡入（`60..76px`）；按压采用双层同步不透明 M3 状态层配色 `#E9DDFF ↔ #CDC0E5`，点击 `Watch ringtone` 切换 `Calisto / Luna / Oberon`，点击 `Wireless emergency alerts` 切换 `On / Off`，其余按钮支持弹簧按压圆角形变）

## `vela-pre-4.0` 模拟器实测结论

| 能力 / 特性 | 编译器 (`aiot-toolkit 2.0.5`) | `vela-pre-4.0` LVGL 运行时 |
|---|---|---|
| `@font-face` + `font-family`（Roboto 400/500 & 像素对照） | ✅ 0 告警 | ✅ 生效且跨页缓存 |
| Material Symbols Rounded `.ttf` 图标字体（PUA 码点） | ✅ 0 告警 | ✅ 6 图标全部锐利渲染 |
| 动态 `borderRadius` 弹簧形变（注意保护 `dn(id, evt)` 追加参数） | ✅ 0 告警 | ✅ 按住 52→16px、松手回弹 52px |
| `background: linear-gradient(...)`（含 `rgba` 透明色标） | ✅ 0 告警 | ❌ 被忽略（不生效） |
| 12 层 `4px` 余弦缓出 `rgba(0,0,0,a)` 顶部遮罩 | ✅ 0 告警 | ✅ 过渡柔滑无明显横纹（`0..74px`） |
| 裁剪真圆弧 `.si-ring` + 正置圆端帽 + `3dp` 黑色间隙 `ScrollIndicator` | ✅ 0 告警 | ✅ 零接缝、无底色泄漏、间隙清晰（`#333333` / `#CCCCCC`） |
| 分角圆角 `border-top/bottom-left/right-radius` | ✅ 0 告警 | ❌ 被忽略（渲染为直角矩形） |
| 零重叠双裁剪 + `scaleY(0.514)` 真半椭圆 `EdgeButton`（`.eb-top-clip` + `.eb-clip` 无 `overflow:hidden`） | ✅ 0 告警 | ✅ `scaleY(0.514)` 准确渲染 `rx=140/ry=72` 半椭圆，渐显过渡 `y=40` 零接缝、静止与按压色层全一致 |
| `ScreenScaffold` 底部 `3dp` 锚定 `EdgeButton` 57 帧延伸形变（`EB_FRAMES` + 动态 `scaleX`/`scaleY`） | ✅ 0 告警 | ✅ 实测 `w=144→186→226→258→280` 随滑入平滑展开与收起，不遮挡 `Cancel`、接缝处零裂纹、容器先显文字滞后淡入、静止/按压 RGB 完全同步（`239/223/255 ↔ 206/190/231`） |
| 父容器 `opacity` + `transform: scale` 作用于重叠裁剪子层 | ✅ 0 告警 | ❌ LVGL 按子层分别叠透导致重叠带，且嵌套 `.eb-clip` 未同步缩放；改用双层同步不透明 `backgroundColor`/`borderColor`（`#E9DDFF ↔ #CDC0E5`）后完美一致 |
| `system.vibrator`（`vibrator.vibrate({ mode: 'short' })`） | ✅ 0 告警 | ❌ 触发 NuttX C 层断言（`miwear_vibrator_run_async` → `uv_async_send` 于 `libuv/src/unix/async.c:212`，JS `try/catch` 无法捕获，导致模拟器重启），已在本实验 Demo 中移除 |

## 命令

```sh
# 拉取/缓存字体、构建 round debug + release（out/exp-direct-render/）
node experiments/direct-render-demo/build.js

# 生成 round Chrome 设计预览（非模拟器/真机实拍）
node experiments/direct-render-demo/preview.js
```
