# 更新记录

## 0.2.2

- 按固定 AndroidX 源码（`CheckboxButton.kt`、`CheckboxButtonTokens.kt`、`AnimateTick.kt`）重做 `CheckboxButton`：24dp 槽内居中 18dp 方框、2dp 圆角与描边、选中 `primary` 填充与 `primaryContainer` 对勾、未选中 `outline` 描边、52dp 按钮高度。
- 实现基于 `fastEffectsSpec`（k=1400）/`slowEffectsSpec`（k=260）临界阻尼弹簧采样与 Oklab 插值的双向 14 帧动画，支持快速反向点击与页面隐藏时定时器清理。
- 修复 `AlertDialog` 与 `Confirmation` 覆盖层在 Xiaomi S4（`vela-pre-4.0`）模拟器上的静止态残留问题：`AlertDialog` 进入 200ms 后显式切换 `ovl-rest`（纯黑背景、scale 1），避免放大残留与底层透出；`Confirmation` 在对勾动画结束后（API 2 为 267ms、API 1 为 250ms）显式切换静态末态并随生命周期清理计时器。
- 清理静态 `Button` 图标槽中对不存在的 `$item.bg` 的引用。

## 0.2.1

- 组件库、库内示例及生成的库代码调整为 Apache-2.0，保留上游许可与版权声明。Demo 仍按 PolyForm Noncommercial 1.0.0 授权，0.2.0 及早期版本保留发布时的许可。

- 修复圆屏 ScrollIndicator 亮段与轨道间过大的间隔，保持 Wear M3 的 3dp 间隙。
- 修复当前 Xiaomi S4 模拟器中小数角旋转与圆头定位的偏差，统一比例档位及像素中心。
- 去掉圆弧 PNG 边缘额外亮线；非圆屏生成时排除圆屏专用逻辑。
- 保留 0.2.0 的 CLI 初始化、类型声明和输出目录保护；修正 CLI 测试在 macOS 临时目录别名下的路径比较。

## 0.2.0

- 使用 Compose 风格的 `.m3.tpl` 编写页面，生成普通 Vela UX 与 JavaScript。
- 注册模板增至 30 个，覆盖媒体操作、播放队列和音频输出选择。
- 增加 `init`、版本查询、参数检查和 TypeScript 类型声明。
- 编译完成后再替换输出目录，拒绝无效标记及输入输出目录重叠。

## 0.1.0

- 在 GitHub 提供首版独立组件库压缩包，支持四类设备的构建期生成。
