# Dialog 覆盖层修复与验证

## 故障与修复

用户截图中的 AlertDialog 在进入后持续保持放大状态，底层 TimeText、标题、列表和滚动指示器穿透到对话框。2026-12-22 在正在运行的 Xiaomi S4（466×466、vela-pre-4.0、API 2 release）模拟器通过 gRPC 截图复现。原生截图未经过修改。

保持 androidx Wear M3 `Dialog.kt` 中的进入与退出弹簧采样。进入 200ms 后切换到显式的 `ovl-rest`，恢复不透明黑色背景与 scale 1；AlertDialog 通过官方 `$watch('dlgOn', 'onDialogVisibilityChanged')` 监听可见状态，Confirmation 由库控制器调度。计时复用 `later()` 生命周期清理，代次检查避免重入旧回调。

复测时发现成功提示 API 2 对勾在该镜像上只显示首帧小点。达到原有描画时长 267ms 后将 image-animator 切换为静态最终对勾；API 1 淡入 250ms 后同样切换显式 opacity 1。保留进入、退出及容器拉伸动效。静态 Button 的图标槽不再引用不存在的 `$item.bg`，保留原有尺寸和无彩色背景。

## 圆屏原生截图

| 修复前 | 修复后 |
|---|---|
| ![覆盖层穿透与放大](emulator/round-alert-before.png) | ![纯黑背景与静止布局](emulator/round-alert-rest.png) |

| 对勾首帧残留 | 显式静态末帧 |
|---|---|
| ![成功提示停在小点](emulator/round-confirmation-before-static.png) | ![成功提示完整对勾](emulator/round-confirmation-rest.png) |

点击确认后的成功提示正常显示，4 秒后回到[对话框列表](emulator/round-confirmation-closed.png)，再次打开可获得[正确静止态](emulator/round-alert-reopened.png)。也在覆盖层修复后的第一轮测试包核对了取消路径。API 2 的中间描画帧仍未进行逐帧原生验收。

安装使用 AIoT Toolkit 的 pre-4.0 路径 `/data/quickapp/app/com.velam3.demo.rpk`，解压到同名应用目录并重启模拟器，使用 `vapp app/com.velam3.demo` 启动。对比实际部署 RPK 的 SHA-256 后再导航、点击和截图。此流程为该镜像的安装和验证方式。

最终 API 2 release 原生验证包 SHA-256 为 `5ced08b342c3cd1ea3fa157d49ad3fd7096ffc67d588e4bae15cd408c95ac081`。

## 四设备设计预览

以下为 Chrome 根据实际生成 UX 和控制器渲染的设计预览，非模拟器或真机截图。

| 圆屏 | Pro | band10 | band9 |
|---|---|---|---|
| ![round](previews/round_alert.png) | ![pro](previews/pro_alert.png) | ![band10](previews/band10_alert.png) | ![band9](previews/band9_alert.png) |
| ![round confirmation](previews/round_confirmation.png) | ![pro confirmation](previews/pro_confirmation.png) | ![band10 confirmation](previews/band10_confirmation.png) | ![band9 confirmation](previews/band9_confirmation.png) |

重建预览命令为 `node tools/preview.js --dialog-overlay`，另输出进入约 100ms 的预览。非圆屏仅完成设计预览及构建验证。

## 构建与包体

四设备 × 两种 API × debug/release 共 16 个 RPK 全部通过 CRC、manifest、资源和许可检查，生成源码摘要均与最终源码匹配。相比此前 0.2.1 的包体增加 271–1,192 字节，告警数仍为 0。详见 [各包对比](build-size-comparison.json)。完整 Demo 的历史包体预算仍未达标。

自动化 15,456 项断言、独立 tarball 的 8 组配置，以及 30 个组件用例与 108 个本地文档链接全部验证通过。

此次修复为本地开发改动。已经公开的 GitHub v0.2.1 发布附件及其 SHA-512 保持原样。
