# 圆屏 ScrollIndicator 修复与验证（2026-12-20）

本轮继续修复右侧滚动条的对齐：除了过大的黑色间隔，还修正了亮段与灰色圆头的位置偏差，以及滑块边缘多出的一圈亮线。默认间隙保持 Wear M3 的 **3dp**。参考仓库固定版本的 [androidx ScrollIndicator.kt](../../ref/androidx-m3-src/ScrollIndicator.kt)。

## 实现与发现

- 原来的黑色圆头遮罩在 3dp 间隙外又增加了描边宽度，造成断开感。改为平头擦除，并补画轨道圆头；短段按官方规则缩小、淡出为圆点。
- 当前 466px 圆屏采用官方默认：50dp 高度、6dp 描边、3dp 间隙、2dp 边距，滑块与轨道共享圆心和半径。
- 在本机 `xiaomi_s4`／`vela-pre-4.0` 模拟器中，小数角度图片旋转的结果接近整数角度，灰色端帽却按小数角定位，导致顶部／底部约 2px 的偏差。现在显式使用整数旋转，加物理像素位置补偿；滑块比例也统一量化到 PNG 的 1% 档位。**这是当前模拟器的适配观察，未推断为所有 Vela／真机的限制。**
- 旧 PNG 的边界采样中心与 CSS 圆头不一致，LANCZOS 还使边缘亮度超过令牌值。改为统一的像素中心几何采样和面积平均，描边中轴与 12px 宽度正确，去掉额外亮边。资源仍为 PNG8。
- 库源码位于 `packages/vela-wear-m3/`；Demo 继续消费库，未手改 `src/`。非圆屏不增加圆屏图层，生成时排除圆屏补偿逻辑。

## 参考图纠正

先前使用的 `position_indicator_round_size_medium_position_mid_emulator.png` 是 **4dp 描边、250dp 屏宽的 IndicatorImpl 测试图**，颜色也与公开 ScrollIndicator 的默认值不同，不能当作本项目默认 6dp／233dp 的同参数验收图。参数来自固定版本的 [ScrollIndicatorScreenshotTest.kt](https://github.com/androidx/androidx/blob/2f557dc1f1ec71edae73e2c16b0e446523c644b7/wear/compose/compose-material3/src/androidTest/kotlin/androidx/wear/compose/material3/ScrollIndicatorScreenshotTest.kt)。

旧拼图移至 `emulator-before-alignment/superseded-mismatched-reference.png`，仅保留工作记录，不用它判断默认样式已对齐。本轮以官方默认几何、实际生成 UX 预览与原生截图交叉核对；不宣称完成 Android/Vela 同渲染器像素级 golden 一致性测试。

## AIoT IDE 模拟器实测

设备：`xiaomi_s4`，466×466，IDE 标注镜像为 `vela-pre-4.0`。通过 IDE 安装 `out/velam3demo-round-api1-release.rpk`，从应用列表启动 `com.velam3.demo`。本轮原生验证为 **API 1 release**；API 2 完成生成、状态检查和构建。

用户授权后，gRPC **仅用于注入列表滑动**；安装、画面核对和截图仍通过 AIoT IDE。原始 PNG 均来自工具栏“截图 → 无表盘”，未修改。中段截图接近列表中心，不代表精确 50% 偏移。

| 位置 | IDE 原始文件名 | 仓库原图 |
| --- | --- | --- |
| 顶部 | `xiaomi_s4-2026-12-20-17-23-16.png` | [466×466 PNG](emulator/round-scroll-top.png) |
| 中段 | `xiaomi_s4-2026-12-20-17-30-57.png` | [466×466 PNG](emulator/round-scroll-middle.png) |
| 底部 | `xiaomi_s4-2026-12-20-17-26-47.png` | [466×466 PNG](emulator/round-scroll-bottom.png) |

实测检查：三个位置均无原先过大的断开；亮段与圆头沿同一弧排列，顶部／底部的偏移显著减小，没有额外亮线。修复后列表滑动与截图期间未出现动画断言；应用启动有短暂黑屏等待，不能据此宣布之前的黑屏问题已修复。

| 原图测量 | 第一轮 | 本轮 |
| --- | ---: | ---: |
| 顶部亮段加权中心角 | -7.906° | -8.465° |
| 底部亮段加权中心角 | +8.049° | +8.529° |
| 亮段像素最高通道值 | 214 | 198 |

本轮首页按 43% 资源档计算的目标中心角约为 ±8.472°；原图测量口径与完整数据见 [JSON](alignment-measurements.json)。这里只衡量三个采样画面，不代表全平台或所有页面的原生误差界限。第一轮原图保留在 `emulator-before-alignment/`。

![模拟器实拍拼图](round-emulator-states.png)

下图仅对原图作局部裁切与 ×3 最近邻放大；从左到右为顶部、中段、底部。

![原生滚动条局部放大](round-scroll-detail.png)

## 四设备设计预览

`previews/` 的 round、pro、band10、band9 顶部／中间／底部共 12 张图片，均为 **Chrome 根据实际生成 UX 与页面 ViewModel 渲染的设计预览，不是模拟器截图**。三种非圆屏以预览及双 API 构建核对，本轮未完成它们的原生复测。

重建命令：

```bash
python3 packages/vela-wear-m3/tools/ui-assets.py --scroll-only
CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tools/preview.js --scroll-indicator
```

## 自动检查

- `node packages/vela-wear-m3/tools/compose-test.js` 通过。
- `node tools/verify.js`：四设备 × basic/enhanced，共 **15,352 项断言**通过。新增覆盖 30%～70% 的 41 档资源 × 101 个位置、比例量化、圆头／短段／端点清理、补偿后理论端点误差小于 1px、12px 中轴宽度及无亮度溢出。数学误差界限不等同于全状态原生实测。
- `npm run test:library`：独立 tarball 的八种设备／API 配置通过。
- `npm run build:all`：四设备 × 双 API × debug/release，共 **16 包**成功，无新增工具链告警。

原始构建明细在被 Git 忽略的 `out/size-report.json` 和构建日志中。旧 81KB／手环 50KB 包体预算仍未达标。

## 包体对比（字节）

改前库源码从当前 `HEAD` 提取到独立临时目录，使用相同消费模板、Node、toolkit 与证书重建；不能把已有旧 `out/` 当作本次基线。

| 设备 | API | 类型 | 改前 | 改后 | 差值 |
| --- | --- | --- | ---: | ---: | ---: |
| round | 1 | debug | 542,099 | 540,371 | -1,728 |
| round | 1 | release | 495,126 | 491,777 | -3,349 |
| round | 2 | debug | 671,203 | 669,466 | -1,737 |
| round | 2 | release | 623,864 | 620,504 | -3,360 |
| band10 | 1 | debug | 463,064 | 462,521 | -543 |
| band10 | 1 | release | 415,516 | 415,289 | -227 |
| band10 | 2 | debug | 569,001 | 568,467 | -534 |
| band10 | 2 | release | 521,116 | 520,884 | -232 |
| pro | 1 | debug | 508,172 | 507,638 | -534 |
| pro | 1 | release | 461,332 | 461,087 | -245 |
| pro | 2 | debug | 637,754 | 637,220 | -534 |
| pro | 2 | release | 590,554 | 590,320 | -234 |
| band9 | 1 | debug | 462,716 | 462,158 | -558 |
| band9 | 1 | release | 415,153 | 414,919 | -234 |
| band9 | 2 | debug | 567,123 | 566,581 | -542 |
| band9 | 2 | release | 519,232 | 519,007 | -225 |

圆屏 release 比同环境改前源码减少 3,349／3,360 字节。非圆屏小幅减少，生成时已排除圆屏专用逻辑。所有包仍超过原先预算，该已有问题不在本次样式修复范围。各包 SHA-256 见 [JSON 对比表](build-size-comparison.json)。
