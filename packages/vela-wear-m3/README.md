# vela-wear-m3

**面向小米 Vela 的 Wear Material 3 Expressive 组件库。**

在构建时把 Compose 形状的页面 DSL（`.m3.tpl`）编译成组件模板、样式、状态逻辑与所需资源，输出普通 UX／JavaScript，不创建额外的自定义组件 ViewModel。适合希望在 Vela JS 快应用中使用 Wear M3 风格，并愿意按当前模板契约组合页面的开发者。

[快速上手](docs/GETTING-STARTED.md) · [API 参考](docs/API.md) · [全部组件与用例](docs/COMPONENTS.md) · [项目展示与下载](https://github.com/heDuke/vela-wear-m3)

## 提供什么

- 30 个注册模板：按钮、卡片、选择控件、数值与分页指示器、时间、列表变换、进度、覆盖层，以及媒体播放页与音量页。
- `round`、`pro`、`band10`、`band9` 四种布局配置，`basic`／`enhanced` 分别要求最低 API 1／API 2。
- 随包图片和 Apache-2.0 最小示例；日常生成不依赖 Python、Chrome、字体下载或父仓库 Demo。
- CLI 与 CommonJS 接口，分别用于项目构建脚本和工具集成。

```js
const { generate } = require('vela-wear-m3')

const result = generate({
  input: 'template',
  output: 'src',
  device: 'round',
  animation: 'basic'
})
console.log(result.device, result.images)
```

### 从 npm 安装

在已执行 `npm init -y` 的空项目中安装 [vela-wear-m3@0.2.2](https://www.npmjs.com/package/vela-wear-m3/v/0.2.2) 与构建工具。0.2.1 起采用 Apache-2.0，适合商业项目与闭源应用集成。需要 Node.js 18 及以上，详细步骤见[快速上手](docs/GETTING-STARTED.md)。从本地源码安装时可先打包，再使用 tarball 路径替换安装命令中的库名和版本。

```sh
npm install -D vela-wear-m3@0.2.2 aiot-toolkit@2.0.5 @aiot-toolkit/jsc@1.0.10
npx vela-wear-m3 init
npx vela-wear-m3 gen --device round
npx aiot build
```

## 0.2.2 修复

按固定 AndroidX 源码重做 `CheckboxButton`（18dp 方框、双向 14 帧弹簧采样与 Oklab 插值动画、快速反向点击与生命周期清理）；修复 `AlertDialog` 与 `Confirmation` 覆盖层在 Xiaomi S4（`vela-pre-4.0`／API 2 release）模拟器上的放大残留、底层透出与对勾首帧残留问题，并清理静态 `Button` 图标槽中不存在的 `$item.bg` 引用。圆屏／Pro／band10 CheckboxButton 已在模拟器实测静止态与中间态，圆屏 Dialog／Confirmation 已在模拟器复测；band9、API 1 原生复测及真机表现仍待进一步验收。

## 0.2.1 修复

修复圆屏 ScrollIndicator 的过大间隙、圆头与亮段的位置偏差及边缘亮线。间隙保持 Wear M3 的 3dp；已在 AIoT IDE 的 Xiaomi S4／API 1 release 中核对顶部、中段与底部。四设备双 API 生成及独立包消费通过；其他镜像与真机仍需验证。

## 使用前了解

组件是**编译期模板**，不是可直接 `<import>` 的自定义组件。页面在 `.m3.tpl` 里用 `Button` / `ScreenScaffold` 等函数描述 UI，在 `<script>` 里写业务 ViewModel；生成器注入控制器并合并同名钩子。函数名、接线范围与 0.2 未接线的回调见[组件指南](docs/COMPONENTS.md#compose-函数名)。部分控制器保留固定字段和范围。不支持的 Compose 参数会在编译期失败。

只编译可信模板：模板表达式会在构建机器上执行。输出目录默认必须为空或带有生成器标记；后续生成会替换它，不要在里面存放手写文件。详见 [generate() 的覆盖行为](docs/API.md#generateoptions)。

AndroidX 参考固定在提交 `2f557dc1f1ec71edae73e2c16b0e446523c644b7`。官方参考样式、可选变体和项目适配变体见组件指南。本库不代表 Google 或小米官方实现，也不承诺完整复现所有 Wear OS 能力。

API 1 存在形变、对勾和弧段动画降级；API 2 使用 `image-animator`。四布局生成与构建已检查，最终原生性能与 API 2 动画验收仍未完成；完整九页 Demo 包体仍超预算。文档展示不作为设备性能证明。

## AI 开发工具使用声明

本库在开发中大量使用 AI 开发工具：AI 助手 Grok Bot（代码、资源管线、文档与对照 AndroidX 源码的设计比对）和 coding agent Codex cloud（按仓库工作约定执行开发与构建任务）。维护者 heDuke 确定方向并在每项改动推送前审阅批准，项目内容的责任由维护者承担。视觉与动效参考来自开源 AndroidX 代码（Apache-2.0）；文档预览默认为 Chrome 设计渲染，除文档明确记录的模拟器检查外不声明真机测试结果。详见[项目说明](https://github.com/heDuke/vela-wear-m3#ai-开发工具使用声明)。

## 资源与许可

重新生成资源时才需要 Pillow、Chrome 等开发工具。Arc 字形使用 Noto Sans SC；输入来源及校验值见 `tools/font-source.json`，字体二进制不随包分发。普通运行时文字使用设备系统字体。

原创部分 © 2026 heDuke，自 0.2.1 起采用 **Apache-2.0**，包括库内示例。可免费商用、收费分发及用于闭源应用。分发包含库代码的生成物时，须遵守 Apache-2.0 的许可、版权、NOTICE 和修改说明要求，并保留适用的第三方声明。0.2.0 及历史版本仍保留原发布许可。

九页 Demo 采用单独的非商业许可，不属于这个独立包。Demo 原创部分及品牌展示素材仍按 PolyForm Noncommercial 1.0.0 授权。第三方权利和许可不变，详见 [LICENSE](LICENSE) 与[第三方声明](THIRD_PARTY_NOTICES.md)。

Material、Material 3、Wear OS、Android 与 Google 是 Google LLC 的商标，小米与 Vela 为其权利人的商标；本库与 Google、小米无隶属、赞助或认证关系。
