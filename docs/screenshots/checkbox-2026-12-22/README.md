# CheckboxButton 样式与动效复测

## 官方参考

固定 AndroidX 源码提交 `2f557dc1f1ec71edae73e2c16b0e446523c644b7` 中的 [CheckboxButton.kt](https://github.com/androidx/androidx/blob/2f557dc1f1ec71edae73e2c16b0e446523c644b7/wear/compose/compose-material3/src/main/java/androidx/wear/compose/material3/CheckboxButton.kt)、[CheckboxButtonTokens.kt](https://github.com/androidx/androidx/blob/2f557dc1f1ec71edae73e2c16b0e446523c644b7/wear/compose/compose-material3/src/main/java/androidx/wear/compose/material3/tokens/CheckboxButtonTokens.kt) 和 `AnimateTick.kt` 定义控件尺寸、颜色与勾选路径。

下列 golden 来自 AndroidX [support-golden 的 Wear M3 目录](https://android.googlesource.com/platform/frameworks/support-golden/+/refs/heads/androidx-main/wear/compose/compose-material3/)，下载时为 androidx-main 分支。

| 选中 | 未选中 |
|---|---|
| ![官方选中](reference/toggle_button_checked_checkbox_emulator.png) | ![官方未选中](reference/toggle_button_unchecked_checkbox_emulator.png) |

24dp 控件槽内居中绘制 18dp 方框，圆角和描边均为 2dp。选中采用 primary 填充、primaryContainer 对勾与按钮底色，未选中采用 outline 描边、surfaceContainer 按钮底色。按钮高度为 52dp。

勾选描画遵循 `AnimateTick.kt` 的两段路径与旋转；取消勾选复现固定版本的擦除路径（该版本擦除分支的截断条件使短线段先消失）。控件进度及颜色分别采样 fastEffectsSpec（k=1400）和 slowEffectsSpec（k=260）的临界阻尼弹簧，颜色按 Oklab 插值。每 33ms 更新独立 PNG8 帧和容器色，双向各 14 帧，最后一帧取精确末态。快速反向点击匹配最近的进度和色阶，页面隐藏时停止定时器并恢复目标静止态；连续反向动画与原生 Compose 连续求解存在采样差异。

## 四设备设计预览

以下为 Chrome 基于生成 UX 的设计预览。

| 设备 | 选中 | 未选中 |
|---|---|---|
| round | ![round 选中](previews/round_checked.png) | ![round 未选中](previews/round_unchecked.png) |
| band10 | ![band10 选中](previews/band10_checked.png) | ![band10 未选中](previews/band10_unchecked.png) |
| pro | ![pro 选中](previews/pro_checked.png) | ![pro 未选中](previews/pro_unchecked.png) |
| band9 | ![band9 选中](previews/band9_checked.png) | ![band9 未选中](previews/band9_unchecked.png) |

| round 动图 | band10 动图 |
|---|---|
| ![round 动图](previews/round_checkbox-motion.gif) | ![band10 动图](previews/band10_checkbox-motion.gif) |

GIF 根据实际 PNG 帧、颜色元数据与 33ms 时间间隔生成，静止端点作展示停留。原生运行时帧率仍待测。`previews/` 中另有双向 66ms 中间态。重建命令为 `node tools/preview.js --checkbox` 和 `python tools/checkbox-motion.py`。

## 验证

`node tools/verify.js` 的 15,712 项断言通过，覆盖四设备及两种 API 的静态资源、双向动画、快速反向点击与生命周期清理。独立 tarball 的 8 组设备/API 配置通过，测试包大小为 1,562,537 字节。30 个组件用例及 109 个本地文档链接检查通过。已公开的 v0.2.1 tarball SHA-512 核对通过。

四设备 × 两种 API × debug/release 共 16 个 RPK 已全部通过归档 CRC、manifest、资源（包括 Checkbox 全部帧）和许可检查，告警数为 0。相较于本轮修复前的包体增加 5,159–12,730 字节，详情见 [各包对比](build-size-comparison.json)。完整 Demo 的历史包体预算仍未达标。

## 原生模拟器

在本机 vela-pre-4.0 的 API 2 release 上，安装包均经 ADB 回读并校验 SHA-256。圆屏、band10 和 Pro 的选中、取消选中、再次选中静止态及两个方向的中间态均已截图。以下是 gRPC 原始截图；中间态为采到的帧，实际帧率和真机表现仍待测。

| 设备 | 选中 | 取消中 | 未选中 | 勾选中 |
|---|---|---|---|---|
| round | ![选中](emulator/round-checked.png) | ![取消中](emulator/round-unchecking.png) | ![未选中](emulator/round-unchecked.png) | ![勾选中](emulator/round-checking.png) |
| band10 | ![选中](emulator/band10-checked.png) | ![取消中](emulator/band10-unchecking.png) | ![未选中](emulator/band10-unchecked.png) | ![勾选中](emulator/band10-checking.png) |
| pro | ![选中](emulator/pro-checked.png) | ![取消中](emulator/pro-unchecking.png) | ![未选中](emulator/pro-unchecked.png) | ![勾选中](emulator/pro-checking.png) |

修复前的[圆屏原生截图](emulator/round-before-checked.png)留作对照。band9 的本机 AVD 已初始化且安装包回读校验成功，用户要求暂停继续测试，因此尚未进行 Checkbox 实际操作与截图。API 1 已完成生成、构建及资源校验，原生复测待定。
