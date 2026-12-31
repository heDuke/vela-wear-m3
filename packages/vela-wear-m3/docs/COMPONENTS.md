# 组件指南 · 0.2.2

[从零接入](GETTING-STARTED.md) · [生成器 API 与模板语法](API.md)

消费页默认写 `pages/<name>/<name>.m3.tpl`：`<template>` 里用 Compose 形状的函数描述 UI，`<script>` 里写业务 ViewModel。生成器按本页用到的函数注入 CSS、head、data 与 methods，并把同名生命周期钩子合并进同一 ViewModel。单独粘贴一行不等于完整页面；基础页从库内 Apache-2.0 最小示例复制。

所有组件是编译期模板，不是 Vela 自定义组件实例。一个页面只展开一份共享状态和调度器。`components/registry.json` 给出模板及必需样式；`componentSource()` 只展开标记绑定，完整条件编译、dp、资源和布局处理由 `generate()` 完成。公开包导出不含 `compileM3`，它只作为 `generate()` 处理 `.m3.tpl` 的内部步骤。

每个组件先给 Compose 最小片段，再保留同一套模板的底层 `#component` 绑定（供 `verify-docs` 与手写 `.ux.tpl`）。`#component` 不是消费页默认写法。

## 公共页面控制器

`base_head.js` 声明模块级计时器、滚动和动作状态，并导入系统 router / vibrator 与 `../../common/m3.js`。因此消费模板需有 `common/m3.js` 引用 `@wear/runtime/m3.js.tpl`。manifest 需声明 system.router / system.vibrator；不需要振动时由消费方替换 `vib` 方法适配器。

`.m3.tpl` 由生成器写入这些片段，业务页不必再 `#include`。手写 `.ux.tpl` 时：`base_data.js` 放在 private 对象内，`base.js` 放在页面方法对象内；private 至少再提供 `tlcBase:-1`，业务页在 onInit 调用 `setLayout([])`。

`pageShow` / `pageHide` / `pageDestroy` 为扩展钩子，`onMotionFrame(id,position)` 接收动作更新。`.m3.tpl` 会把各组合里的这些钩子以及 `pressSpring` / `pressStyle` / `demoClose` / `overlayBack` 重命名后合并；业务方法可用同样的钩子名。手写 `.ux.tpl` 时必须自行合并同名钩子。不要覆盖 `cleanup`，也不要丢掉基础 `onHide` / `onDestroy`。

`press(id)` / `release(id)` / `cancelPress()`、`animateControl(id,target,initial,stiffness)` 和 `hold(id,callback,every=120)` 共享动作调度器（stiffness 省略时为按压反馈：按下 1400、抬起 260；给定时为双向同一临界阻尼弹簧，且首帧立即计算）。页面若定义 `pressSpring(id)` 返回 `[kIn,kOut]`，该 id 改用临界阻尼精确解（按墙钟计算，适合 12600 这类显式 Euler 不稳定的刚度，首帧在按下时绘制）；`pressStyle(id,p)` 可返回自定义样式代替默认透明度反馈（Stepper 用它做底色与形状）。hold 在 500 ms 后按 every 重复，Stepper 传 60 ms。业务 disabled 状态需在触发前拒绝，Switch 和 Stepper 控制器已处理；取消后抬手不会重新触发。使用者声明所有会在模板读取的反馈键，或在 `setLayout` 后通过赋予完整 feedback 对象增加键。

## 按钮与卡片

`button` 参数：id / label / variant / ink / icon 为运行期表达式字符串，onClick 为方法或调用表达式。variant 是样式类（bf / bt / bo / bc / bpc / bd），ink 是文字类（c-onPri / c-onS / c-pri / c-dis）。禁用按钮用 bd，并由消费端阻止事件；常规按钮的图标可传已有图片 URI。

`icon-button` 同样接收 id / variant / icon / label / onClick。`compact-button`、`button-morph` 和 `icon-button-morph` 使用固定绑定状态：引入 buttons.head.js、buttons.timer.js、buttons.data.js 和 buttons.methods.js，提供点击 `tap(label)`。按压方法和 onMotionFrame 已由该控制器实现。按钮额外形变和播放暂停过渡保留适配标记，不能把它们都称作官方默认。

`card` 的 id 是编译期控件标识文字，variant 是 `card cs` 或 `card co`，content 是消费方可信 Vela 标记。该字段没有运行时 slot；卡片中的内容字体、行数与 AppCard 元信息由消费页面组合。卡片反馈调用通用 press / release / vib。

## 选择与数值

Switch / Checkbox / Radio / InlineSlider 页引入 selection.head.js（已包含 range.head.js）、selection.data.js（已包含 range.data.js）、selection.methods.js、range.js；样式为 toggles.css / range.css。Switch 接收 item / index 表达式，两种官方组合由 `variants(kind)` 创建：kind 0 无行首图标、kind 1 有行首图标；滑块内对勾始终绘制（androidx 默认，已移除“无对勾”变体）。每个数组项包含 id、checked、disabled、leading、label、caption、dir、frame、src；使用 toggleSwitch(index)，按压反馈用 pressSwitch / releaseSwitch，切换页面前 stopSwitches。

Checkbox：bt、checkSrc、checkSt，方法 tBt；Radio：sel、radios（id / label / st），方法 pick(index)。InlineSlider：lvl 0–5、sliderMode 0/1/2 对应连续/分段/变色、sliderStyle、separators，调用 updateSlider / dec / inc。首版控制器使用这些既定范围；扩展范围需同步控制器与资源映射，不能只改展示数字。

Stepper / LevelIndicator 可以独立使用 range.head.js、range.data.js、range.js 和 range.css。stepValue 为整数 0–10；stepEnabled 控制禁用。层级值由 updateRange 驱动 StepperLevelIndicator：数值变化时按 tween(500 ms, CubicBezier(0,0,0,1)) 从当前动画位置重新开始（不继承速度，33 ms 定时器），进入页面时直接到位；与列表滚动无关。使用 openStepper / openLevel 进入演示；长按来自 rangePress / rangeRelease / stepClick；最小最大值不可越界。range.tpl 是全屏结构，level-indicator 则可作为单独图形组件使用。

## 分页、时间与进度

分页引入 pager.head.js、pager.data.js、pager.methods.js、pager.css，使用 page-indicator 模板。pageIndex 从 0 起，pageCount 至少 1；横纵模式由 demoMode 的 hpager / vpager 指定，调用 updatePages 刷新。修改 pageCount 后需夹紧索引并重置 pageWindow。页面隐藏清理 pagerTimer；分页触摸区自行消费返回方向手势，拖动超过 25% 才提交，首末页夹紧。

TimeText 使用公共时间状态，默认分钟边界更新；用 onTick 扩展秒级展示时需用 clockSecondsVisible 限制可见范围。Pro 默认直排，round / band 使用 Arc。独立 Arc 可调用生成上下文的 arcTemplate(false/true)，绑定 clockGlyphs / statusGlyphs。字形度量来自随包资产记录，不可替换 PNG 却保留旧度量。Arc 遵守 Wear M3 MaxSweepAngle 70° 与 edgePadding 2dp；状态+分隔符+时间放不下时整段丢弃状态（保留时间），不做逐字截断。九页 Demo 中 `.arc-row` / `.arc-panel` 为短行内高度（字形行高+边距），弧字绝对定位且 transformOrigin 仍指向表盘圆心；全页顶栏 TimeText 叠层不受影响。TimeText 不绘制实心背景底板（无弧形黑底、无黑色胶囊）；按 Wear M3 行为，页面顶部叠一张 `top_scrim.png` 渐隐遮罩（列表之上、时间字形之下），内容滚到时间下方时渐隐。遮罩由 `tools/top-scrim.py` 按设备生成（Vela 未声明 CSS 渐变支持）：时间字形区上 75% 实黑，向下 smoothstep 渐隐至字形底 +10dp；图片会吞掉该条带内的触摸，因此只覆盖顶部窄条。

ScrollIndicator 使用 siVisible / siSt / siSrc，由 setLayout 和共享滚动调度器更新；不可滚动时隐藏。圆屏另由 siEnds 更新轨道圆头与短段圆点：按 androidx `ScrollIndicator.kt` 的 50dp 高度、5/6dp 描边、3dp 间隙及 2dp 边距，使用 `2·asin(height / (2·usableRadius))` 计算弧角；间隙角包含描边宽度，是圆头中心之间的距离，不能再在黑色遮罩的圆头上重复添加描边。轨道段短于间隙角时，圆点半径和透明度按段长缩小；非圆屏不生成这些图层。仅重绘圆屏资源可执行 `python3 packages/vela-wear-m3/tools/ui-assets.py --scroll-only`（不需要重新生成字形）。

本机 Xiaomi S4／vela-pre-4.0 模拟器的小数角图片旋转结果接近整数角，圆屏因此显式使用整数旋转并以物理像素位置补偿；比例统一到 PNG 的 1% 档，端帽落在同一像素格。圆弧 PNG 用像素中心采样和面积平均，避免与 CSS 圆头的中轴偏差及 LANCZOS 亮边。该适配已在 API 1 release 的顶部、中段、底部核对，尚未验证所有镜像或真机。

TLC 列表消费项 items 需有 id / st，tlcBase 在派生布局中自动定位 items 的重复行，tlcOn 控制启停。每项外壳使用 transforming-list-item，参数 style 为当前项样式表达式，content 为可信 Vela 子树。

进度引入 progress.head.js、progress.data.js、progress.methods.js、motion.css。kind 是 ring / ringThin / ringLarge / indeterminate / seg / segBinary / arcLoading / linear / linearThick / overflow / arc；pct 通常 0–100，overflow 允许超过 100。paintProgress 立即提交；setProgress 动画变化；updateLoading 控制当前可见播放器。模板中的 list-item type=progress 与控制器 rowBounds('progress') 对应，不可改名却不改控制器。显示、隐藏与滚动钩子由控制器管理，禁止额外自动播放循环。

## 对话框与确认层

alert-dialog 默认消费 dlgOn / dlgOut / pressId，并调用 dlgCancel / dlgOk；消费端负责打开和关闭逻辑。Compose 编译器注入 dlgEntering、onDialogVisibilityChanged 与 dlgOn 的 `$watch`，进入 200ms 后切换到显式的静止样式（背景不透明、scale 1）。直接展开内部模板时也须接入 dialog.data.js 与 dialog.js，以及 dialogEpoch 模块状态和初始化监听。模板初始文案是示例文字，使用方可通过 componentSource 的结果组合或提供自己的标题/正文模板；其结构、几何和触控区来自库。

confirmation 使用 cfOn / cfOut / cfEntering / cfCheckRest / cfBlobOn / cfIconOn / cfTextOn，模块变量 cfTimer / confirmEpoch；增强版还需 checkFrames。引入 confirm.data.js、confirm.js、confirm.css、overlay.css，调用 showConfirm / hideConfirm / clearConfirm。默认 4 秒结束；弹层 200ms 进入 opacity 0→1、scale 1.25→1，随后显式切到静止样式，200ms 退出 opacity 1→0、scale 1→1.25（androidx 弹簧采样为线性关键帧，`ui-context.js` ovCss，与 AlertDialog 共用）；100ms 同时挂载拉伸容器（400ms、20ms 采样弹簧）、对勾与文字（200ms 淡入、无 CSS 延迟）。API 1 对勾淡入 250ms、API 2 描画 267ms 后显示最终静态图标，以避免原生动画停在首帧。关闭、重入和隐藏必须通过这些入口，不能另建不带代次检查的延迟回调。

edge-button 使用 ebSt、通用按压方法与 showConfirm 回调。应用不需要确认层时可绑定自己的事件处理；保持边缘几何与底部列表留白规则。`.m3.tpl` 会合并同页重名扩展钩子；手写 `.ux.tpl` 时由消费方自行合并。

## 媒体控件

复刻 Horologist media-ui-material3 / audio-ui-material3 的播放页组件（规格、包体与降级见 [MEDIA.md](MEDIA.md)）。Compose：`PlayerScreen`、`MediaButtonRow`、`MediaInfo`、`VolumeScreen`。`.m3.tpl` 会注入 media 组合（`VolumeScreen` 改走 volume 组合）。手写 `.ux.tpl` 使用 `media-play-pause`、`media-controls`、`media-info`，以及 P2 的 `media-settings`、`media-volume-level`、`media-player` 和 P3 的 `volume-screen`。共用 media.head.js、media.data.js、media.methods.js 和 media.css；全屏非列表结构，放在 list 外。一个页面只放一个控制行 / 一个 media-player。

控制器只用 `md*` 名称，不定义 pageShow / pageHide / onMotionFrame / press：消费页在 pageShow 调 `mdShow()`、pageHide 调 `mdHide()`。状态入口：`mdSetPlaying(b)`、`mdSetProgress(0..1)`、`mdSetLoading(b)`、`mdSetEnabled({play,prev,next})`、`mdSetMeta(title,artist)`、`mdSetInfo('ready'|'loading'|'none'[,text])`、`mdSetState('playing'|'paused'|'loading'|'none'|'disconnected')`、`mdSetOutput('headphones'|'watch'|'none')`、`mdSetSettingsEnabled(b)`、`mdSetVolume(v[,show])`、`mdShowVolume([v])`、`mdLvHide()`。页面回调：`mdOnPlay`、`mdOnPause`、`mdOnPrev`、`mdOnNext`、`mdOnSeek(秒)`、`mdOnOutput`、`mdOnMore`。禁用键的触摸在控制器内拒绝。

可选音频适配器：再引入 media-audio.head.js（模块区，导入 `@system.audio`）与 media-audio.methods.js（放在 media.methods.js 之前），它提供 mdOnPlay / mdOnPause / mdOnSeek；页面调用 `mdaOpen(src, meta)`，在 pageDestroy 调 `mdaStop()`，可选回调 `mdOnEnded`、`mdOnAudioError`。manifest 需声明 `system.audio`；后台播放另需 `config.background`，并经过上架审核。没有 timeupdate 事件，进度每秒轮询一次，只在页面可见且播放中进行。

可选音量适配器：再引入 `media-volume.head.js`（导入 `@system.volume`）与 `media-volume.methods.js`；`mdShow`/`mdHide` 会联动 `mdvShow`/`mdvHide`。`mdvSet(v)` 写 `setMediaValue` 并显示电平；首次 `getMediaValue` 只更新徽章（对齐官方 drop(1)）。manifest 声明 `system.volume`。

播放页：包含 PlayerScreen 的 MediaColumn 会自动注入媒体音量适配器：媒体音量变化时，播放页淡入与音量页相同的音量电平（round 为左侧弧，pro / 手环为左侧直条），不显示增减按钮，约 2.5 s 后淡出。首次读取只更新徽章；页面隐藏期间（例如进入音量页）音量发生变化，返回时也会显示。使用时须在 manifest 的 features 中声明 {"name": "system.volume"}（生成器不会自动添加）；不支持 system.volume 的固件（如 vela-pre-4.0）上，调用异常会被捕获，不影响播放页。band10 / band9 的播放页音量条从下端缩短，避免碰到上一首按钮：band10 为 left 3、top 198、宽 10、高 95 px，band9 为 left 3、top 188、宽 10、高 92 px；音量页保持原长度。

音量页 `volume-screen`（P3，Horologist VolumeScreen）：除媒体控件的 head / data / methods 外，还要引入 Stepper 的 range.head.js / range.data.js / range.js 与 volume-screen.head.js / volume-screen.data.js / volume-screen.methods.js（方法顺序：volume-screen.methods.js → range.js → media.methods.js → base.js），样式 media.css + range.css。onInit 调 `volSetup({max,value,output,name,binding})`，pageShow / pageHide 调 `volShow()` / `volHide()`（不要再调 mdShow / mdHide）。默认绑定 `@system.volume`（manifest 声明 `system.volume`）：进入时 `getMediaValue` 定位，每步 `setMediaValue(v/max)`，系统音量变化回写；`binding:false` 只发事件。其他入口：`volSet(v)`、`volUp()`、`volDown()`、`volSetOutput('headphones'|'watch'[,name])`；回调 `volOnChange(v)`、`volOnDevice()`（点设备键；Vela 无音频路由接口，官方的输出选择需页面自己处理）。

## Compose 函数名

文档只列出当前能编过的函数。`modifier` / `colors` / `shape` 等参数会在编译期失败。lambda 只允许方法调用或简单赋值，不能写 `if` / `await`。`onClick` 接到 Button / IconButton / CompactButton；`SwitchButton` / `Slider` / `Stepper` / 对话框上的 Compose 回调在 0.2 **不接线**，仍走控制器方法。`PlayPauseButton`、`SettingsRow`、`VolumeLevelIndicator` 不能作为独立函数调用（会报 unknown component），由 `PlayerScreen` 内部展开。

| Compose | 注册模板 | 接线 |
|---|---|---|
| `ScreenScaffold` | 注入 TimeText、ScrollIndicator、非圆屏返回 | `title`、`showBack` / `timeText` / `scrollIndicator`（默认 true）、`siFrac` |
| `TransformingLazyColumn` + `item` / `items` | transforming-list-item | 列表项需 `id` / `st` |
| `Button` `FilledTonalButton` `OutlinedButton` `ChildButton` | button | `onClick` lambda；`enabled = false` 无事件；`variant` / `ink` / `icon` / `label` / `secondaryLabel` |
| `IconButton` `FilledIconButton` `FilledTonalIconButton` `OutlinedIconButton` | icon-button | `onClick`；`variant` / `icon` |
| `CompactButton` | compact-button | 无 label 时固定「添加」演示；有 `onClick` + `label` 时内联 |
| `ButtonMorph` / `IconButtonMorph` | button-morph / icon-button-morph | 固定演示；页面提供 `tap` / `togglePlaying` |
| `Card` `OutlinedCard` `TitleCard` `AppCard` | card | 子树 `Text` / `Icon` / `Row`；点击 `vib()` |
| `SwitchButton` `CheckboxButton` `RadioButton` `Slider` | switch-button / checkbox-button / radio-button / inline-slider | 仍用 `toggleSwitch` / `tBt` / `pick` / `updateSlider`；`onCheckedChange` / `onValueChange` 不接线 |
| `Stepper` / `StepperLevelIndicator` | stepper / level-indicator | `openStepper`、`stepValue` 0–10；`visible` / `onValueChange` 不接线 |
| `HorizontalPager` / `VerticalPager` | page-indicator | `openHorizontalPager` / `openVerticalPager` |
| `TimeText` / `ScrollIndicator` | time-text / scroll-indicator | Scaffold 默认注入 |
| `CircularProgressIndicator` 等 / `ProgressIndicator` | progress-indicator | `setProgress` / `paintProgress` |
| `AlertDialog` / `SuccessConfirmationDialog` | alert-dialog / confirmation | `dlgOn`、`showConfirm`；`visible` / `onDismissRequest` 不接线 |
| `EdgeButton` | edge-button | 业务提供 `showConfirm`；`onClick` 不接线 |
| `PlayerScreen` / `MediaButtonRow` / `MediaInfo` / `VolumeScreen` | media-player / media-controls / media-info / volume-screen | `md*` / `vol*` |
| `MediaColumn` / `MediaActions` / `MediaQueue(header)` / `MediaOutputPicker` | （纵向 scroll）/ media-actions / media-queue / media-output-picker | `ma*` / `mq*` / `op*` |
| `NativeSwitch` / `NativeSlider` | （系统控件对照） | `nWifi` / `nLvl` |
| `Text` `ListHeader` `Note` `Icon` `ClockPanel` `ArcTimeText` | 内联 markup | 无独立 registry 项 |

`ScreenScaffold` 的兄弟节点（`Stepper`、分页器、`AlertDialog`、`SuccessConfirmationDialog`、`EdgeButton`）展开为 list 外覆盖层。

## 基础页面与依赖的插入位置

推荐在 `pages/<name>/<name>.m3.tpl` 编写页面；生成器会注入下表中的 CSS / head / data / methods。项目同时保留最小示例的 app、manifest 和 `common/m3.js`：

```html
<template>
fun IndexScreen() {
  ScreenScaffold(showBack = false) {
    TransformingLazyColumn {
      item {
        Button(onClick = { toggle() }, icon = { Icon(icon) }, label = { Text(label) })
      }
      item { Text(count) }
    }
  }
}
</template>
<script>
export default {
  private: {
    isHome: true,
    label: '点击计数',
    icon: '/common/img/star_primary_24.png',
    count: 0
  },
  toggle() { this.count++ }
}
</script>
```

手写 `.ux.tpl` 时仍使用下面的基础骨架：

```html
<template>
<div class="page">
  <list class="lst" onscroll="onScroll">
    <list-item type="padt" class="li-padt"></list-item>
    <list-item type="example" class="li-56">
      <!-- 在这里插入普通列表组件；全屏／覆盖层放在 list 外 -->
    </list-item>
  </list>
</div>
</template>
<style>
/* #include @wear/m3.css */
/* 在这里引入组件 CSS 或插入生成几何 */
</style>
<script>
// #include @wear/base_head.js
// 组件 head、模块计时器放在这里
export default {
  private:{
// #include @wear/base_data.js
    tlcBase:-1,isHome:true,label:'保存',icon:'/common/img/star_primary_24.png'
    // 组件 data 片段放在这里；注意属性间逗号
  },
  onInit(){this.setLayout([])},
  save(){this.vib()},
  // 组件 methods 与业务回调放在这里
// #include @wear/base.js
}
</script>
```

组件 `id` 应在同页唯一。所有被模板读取的字段应预先在 private 中声明；禁用、事件和业务数据由页面维护。基础状态含滚动、时间与按压字段，不代替组件专属 data。

### 控制器组合清单

| 组合 | CSS / 几何 | 模块级片段 | private 片段 | 方法片段 / 初始化 |
|---|---|---|---|---|
| 普通按钮、卡片 | `buttons.css` / `cards.css` | 基础 head | 基础 data + 业务字段 | 基础方法 + 点击回调 |
| 形变按钮族 | `buttons.css` | `buttons.head.js`、`buttons.timer.js` | `buttons.data.js` | `buttons.methods.js`，另提供 `tap(label)` |
| 选择与 Slider | `toggles.css`、`range.css` | `selection.head.js`（已含 range head） | `selection.data.js`（已含 range data） | `selection.methods.js`、`range.js`；onInit 调用 `updateSlider()`、`updateRange()` |
| Stepper / Level | `range.css` | `range.head.js` | `range.data.js` | `range.js`；onInit 调用 `updateRange()` |
| 分页 | `pager.css` | `pager.head.js` | `pager.data.js`，模块另导入 pageDots / pagerState | `pager.methods.js`；打开演示或调用 `updatePages()` |
| 进度 | `motion.css` | `progress.head.js`，模块另导入 progressImage | `progress.data.js` | `progress.methods.js`；onInit 调用 `paintProgress(50)` |
| 时间 / Scroll / TLC | `m3.css` 已含基础几何 | 基础 head | 基础 data，TLC 另提供 items | 基础方法与 `setLayout([])` |
| Confirmation | `overlay.css`、`confirm.css` | 业务声明 cfTimer / confirmEpoch | 下文列出的 cf 状态与增强帧 | `confirm.js` |
| AlertDialog | `overlay.css`、`$[dlgCss()]` | 基础 head、dialogEpoch | dlgOn / dlgOut / dlgEntering | dialog.js、业务开关与取消／确认回调 |
| EdgeButton | `edge.css`（已含 ebCss） | 基础 head | 业务声明 ebSt:{} | 默认调用业务 `showConfirm()` |
| 音量页 volume-screen | `media.css`、`range.css` | `media.head.js`、`range.head.js`、`volume-screen.head.js` | `media.data.js`、`range.data.js`、`volume-screen.data.js` | `volume-screen.methods.js`、`range.js`、`media.methods.js`；onInit 调 `volSetup()`，pageShow / pageHide 调 `volShow()` / `volHide()` |
| 媒体列表 media-list（P4） | `media-list.css` | `media-list.head.js` | `media-list.data.js` | `media-list.methods.js`；先 `setLayout(mlLayout(..))`，再 `maSet` / `mqSetItems` / `opSetup` |
| 媒体控件 | `media.css` | `media.head.js`（音频另加 `media-audio.head.js`；音量另加 `media-volume.head.js`） | `media.data.js` | `media-audio.methods.js` / `media-volume.methods.js`（可选）、`media.methods.js`；onInit 调 `mdSetMeta()`，pageShow / pageHide 调 `mdShow()` / `mdHide()` |

上表中的片段全部通过 `@wear/` 引入。控制器方法结尾通常带逗号，按 JS 对象成员插入。`head` 和计时器不放入 private；`data` 不放入模块作用域。

### 多控制器同页

`.m3.tpl` 会把各组合里的 `pageShow` / `pageHide` / `pageDestroy` / `onMotionFrame` / `pressSpring` / `pressStyle` / `demoClose` / `overlayBack` 重命名后合并进页面 ViewModel。业务方法用同样的钩子名即可，不要覆盖 `cleanup`、`onHide`、`onDestroy`。模块级变量（如 `cfTimer`）仍按组合共享，同一页面不要放两套互相冲突的模块状态。

手写 `.ux.tpl` 时仍须自行合并同名钩子。首次接入建议每页先使用一个控制器组合。

## 全部模板与最小用例

### button

Compose：`Button`（Filled）、`FilledTonalButton`、`OutlinedButton`、`ChildButton`。`onClick` 接到页面方法或简单赋值。`enabled = false` 编成禁用外观且无事件。`variant` / `ink` 覆盖预设类。

```
Button(onClick = { save() }, icon = { Icon(icon) }, label = { Text(label) })
FilledTonalButton(onClick = { tap(item.label) }, label = { Text(item.label) })
Button(onClick = { }, enabled = false, label = { Text("暂不可用") })
```

底层标记：

```html
<!-- #component button {"id":"'save'","label":"label","variant":"'bf'","ink":"'c-onPri'","icon":"icon","onClick":"save"} -->
```

参数全部为字符串，默认分别为 `$item.id`、`$item.label`、`$item.cls`、`$item.ink`、`$item.icon`、`onButtonClick`。`bf` Filled、`bt` Tonal、`bo` Outlined、`bc` Child、`bpc` 项目颜色变体、`bd` Disabled；选择匹配的文字颜色类。依赖 buttons.css 与基础控制器。`bd` 只控制外观，消费端回调仍必须拒绝禁用操作。基础反馈两种 API 均可用。

### icon-button

Compose：`IconButton`、`FilledIconButton`、`FilledTonalIconButton`、`OutlinedIconButton`。`onClick` 接线；`variant` 覆盖容器类。当前不显示 label。

```
FilledIconButton(onClick = { save() }) { Icon(icon) }
IconButton(onClick = { tap(item.name) }, variant = item.cls) { Icon(item.icon) }
```

底层标记：

```html
<!-- #component icon-button {"id":"'star'","variant":"'bf'","icon":"icon","label":"'收藏'","onClick":"save"} -->
```

默认 id / variant / icon / label / onClick 为 `$item.id` / `$item.cls` / `$item.icon` / `$item.name` / `onButtonClick`。依赖 buttons.css、基础控制器和匹配的图标图片；当前模板未使用 label 参数，不显示标签，也不创建额外的无障碍 API。颜色类可用 `bf`、`bt`、`bo`、`bd`；禁用业务由回调拦截。这里是静态容器，不包含形变播放器。

### compact-button

Compose：`CompactButton()` 无参数时展开固定「添加」演示（形变组合）。带 `onClick` 与 `label` 时编成内联按钮。

```
CompactButton()
CompactButton(onClick = { tap("更多") }, label = { Text("更多") })
```

底层标记：

```html
<!-- #component compact-button {} -->
```

无可替换占位参数。使用形变按钮族组合，固定读 `compactSrc`、调用 `press('compact')`／`release('compact')`／`tap('添加')`。当前文字为“添加”，可在消费模板组合自己的标记。可见高度 32dp、触控区至少 48dp；额外形变是项目适配，basic 端点切换、enhanced 补中间帧。

### button-morph

Compose：`ButtonMorph()`。无业务 `onClick` 参数，固定读 `buttonMorphStatic`。

```
ButtonMorph()
```

底层标记：

```html
<!-- #component button-morph {} -->
```

无占位参数。使用形变按钮族组合，读 `buttonMorphStatic`，调用 `buttonMorphPress`／`buttonMorphRelease`；模板只演示按压形变，没有业务 onclick。文字固定“按住体验”。basic 为端点变化，enhanced 使用中间资源帧。

### icon-button-morph

Compose：`IconButtonMorph()`。固定演示，调用 `togglePlaying`。

```
IconButtonMorph()
```

底层标记：

```html
<!-- #component icon-button-morph {} -->
```

无占位参数。使用形变按钮族组合，读 `morphStatic`、`playSrc`，调用 `morphPress`／`morphRelease`／`togglePlaying`。播放／暂停过渡为项目适配；该状态过渡使用逐帧状态更新，容器中间形变帧由 enhanced 提供。页面隐藏要停止 playTimer 并恢复容器。

### card

Compose：`Card` / `OutlinedCard` / `TitleCard` / `AppCard`。子树用 `Text`、`Icon`、`Row`。点击固定 `vib()`，没有通用 `onClick`。

```
Card {
  Text("提示", typography = "title")
}
OutlinedCard {
  Row { Icon(icon); Text(item.label, typography = "body") }
}
```

底层标记：

```html
<!-- #component card {"id":"info","variant":"card cs","content":"<text class=\"t-titleM c-on\">提示</text>"} -->
```

id / variant / content 均必须提供字符串；没有默认值。`id` 是静态标记文字，`variant` 是静态类串，`content` 是可信 Vela 标记。使用 cards.css、基础按压控制器，点击固定调用基础 `vib()`，不是通用 onClick 参数。`card cs` 为填充，`card co` 为描边。标题、AppCard 元信息等由内容子树组合，两种 API 均可用。

### switch-button

Compose：`SwitchButton`。写在 `items(switches)` 里。`checked` / `onCheckedChange` / `enabled` / `label` **0.1 不接线**，运行时仍读 `$item` 并调用 `toggleSwitch($idx)`。

```
items(switches) { item ->
  SwitchButton(
    checked = item.checked,
    onCheckedChange = { item.checked = it },
    label = { Text(item.label) }
  )
}
```

底层标记：

```html
<div class="switch-list" for="{{switches}}">
<!-- #component switch-button {"item":"$item","index":"$idx"} -->
</div>
```

使用选择与 Slider 组合。item / index 默认 `$item` / `$idx`；item 字段见上文。`variants(0..1)` 分别是无行首图标、有行首图标（Primary 着色），每种都含开启／关闭／禁用两态，滑块内始终有对勾。调用 `toggleSwitch(index)`，禁用直接返回。

时序按 androidx SwitchButton：滑块位置/半径走 fastEffectsSpec（临界阻尼，stiffness 1400，约 178ms 到 99%），轨道、描边、滑块、对勾透明度走 slowEffectsSpec（stiffness 260，约 412ms），对勾为官方两段 2dp 圆头描边，以滑块中心按 1−(1−p)³ 缩放。精灵按方向和时间索引（开/关各 14 帧，每 33ms 一帧，最后一帧为精确终态），点击后首帧立即显示；动画中途反向时跳到反方向序列里滑块位置最接近的一帧（颜色可能小幅跳变）。容器背景/描边用 CSS transition 420ms cubic-bezier(0.2,0.1,0.2,1) 拟合 slowEffectsSpec；文字颜色 Vela 不支持 transition，瞬时切换。禁用态按官方合成：选中滑块为 Background 38% 叠在 12% 轨道上。标签 15/18 粗体（Vela 无 500 字重）最多 3 行，副标签 13/16 最多 2 行、间距 1dp，选中时副标签 onPrimaryContainer 0.9。

手环适配：官方左右并排在 117dp 宽的卡片上只剩不到 52dp 给文字，因此标签纵向堆叠、开关放在下一行末端（右对齐，间距 6dp）；标签 13、副标签 11、行首图标 20dp，与库内其他手环标签一致。两种 API 共享静态几何和当前状态过渡资源。

### checkbox-button

Compose：`CheckboxButton()`。无参数；`tBt()` 切换固定 `bt` 字段。

```
CheckboxButton()
```

底层标记：

```html
<!-- #component checkbox-button {} -->
```

无占位参数。选择组合提供 bt（boolean）、checkSrc、checkSt 和 `tBt()`，固定文案与点击结构来自模板，默认勾选。依据 `CheckboxButton.kt`，控件 24dp，居中方框 18dp、圆角 2dp、描边 2dp；选中填充 primary、对勾 primaryContainer，未选中 outline 描边，容器颜色在 primaryContainer 和 surfaceContainer 之间变化。依据 `AnimateTick.kt` 与 `MotionScheme.kt`，双向动画各 14 帧，33ms 采样 fastEffectsSpec（k=1400）与 slowEffectsSpec（k=260）的无回弹弹簧，容器色和控件图同步。快速反向点击使用最接近当前进度与色阶的预渲染帧，属于 Vela 资源采样适配；隐藏时停止 checkTimer 并恢复目标静止态。两种 API 均使用相同 PNG8 资源。不提供独立 disabled 绑定；需要禁用时消费方同时控制外观与事件。

### radio-button

Compose：`RadioButton`。写在 `items(radios)` 里。`selected` / `onClick` **不接线**，仍调用 `pick($idx)`。

```
items(radios) { item ->
  RadioButton(selected = item.id, onClick = { pick() }, label = { Text(item.label) })
}
```

底层标记：

```html
<div class="radio-list" for="{{radios}}">
<!-- #component radio-button {"item":"$item","index":"$idx"} -->
</div>
```

选择组合提供 sel、radios 和 `pick(index)`；item / index 默认 `$item` / `$idx`，每项含 id、label、st。使用共享状态动画更新选中点透明度与缩放；无单独 disabled 参数，需业务适配。

### inline-slider

Compose：`Slider`。`value` / `onValueChange` / `steps` **不接线**，仍读 `lvl` 并走 `dec` / `inc` / `updateSlider`。

```
Slider(value = lvl, onValueChange = { lvl = it }, steps = 6)
```

底层标记：

```html
<!-- #component inline-slider {} -->
```

无占位参数。选择组合提供 lvl（0–5）、sliderMode（0 连续／1 分段／2 变色）、sliderStyle、separators，以及 `dec()`、`inc()`、`nextSlider()`。初始化 `updateSlider()`；到边界不增减。窄屏轨道独占一行属于项目适配。它不是任意 min/max/step 的通用 Slider；两种 API 的几何一致。

### stepper

Compose：`Stepper()`，作为 `ScreenScaffold` 的兄弟节点（覆盖层）。`visible` / `onValueChange` **不接线**。业务用 `openStepper()` 进入；数值仍是 `stepValue` 0–10。

```
ScreenScaffold {
  TransformingLazyColumn {
    item { Button(onClick = { openStepper() }, label = { Text("全屏调节音量") }) }
  }
  Stepper()
}
```

底层标记：

```html
<!-- 放在 list 外，业务通过 openStepper() 进入 -->
<!-- #component stepper {} -->
```

无占位参数。独立 range 组合，demoMode 初始空串；`openStepper()` 设为 stepper，`openLevel()` 设为 level，两者当前复用同一全屏结构（对应 androidx `Stepper`：fillMaxSize，0.35 / 0.3 / 0.35 三段、8 dp 间距，按钮区 5.2% 屏高内边距，60×48 dp 按钮）。所有设备都没有返回头部，靠右滑返回；数值与标签放在中段内容里。stepValue 为 0–10 整数，stepEnabled 为 boolean；调用 `stepClick('plus'/'minus')` 或长按入口（500 ms 后每 60 ms 重复，抬手不再额外步进）。按下时按钮底色 PrimaryContainer #4D3D76 → 叠加 10% Primary 的 #5D4D84，增强版形状 CornerFull → 8 dp（按下刚度 12600，抬起 260）。`toggleStepEnabled()` 切换禁用，禁用时按钮、数值和标签都变为 #5D5A61 系。手势与基础返回处理退出 demoMode。两种 API 均可用。

### level-indicator

Compose：`StepperLevelIndicator()`。跟随 `stepValue`；调用 `updateRange()`。

```
StepperLevelIndicator()
```

底层标记：

```html
<!-- #component level-indicator {} -->
```

无占位参数。对应 androidx `StepperLevelIndicator`（ScrollIndicator.kt `drawCurvedIndicator`）：所有设备都画在屏幕宽度圆上的左侧弧（半径 W/2−2−3 dp，6 dp 圆头描边，3 dp 间隙随数值移动；当某段扫角 ≤ 间隙时画成半径 0→3 dp、透明度 0→1 的圆点）。实现为两张整弧图片绕屏幕中心旋转 + 两张静态黑色遮罩 + 两个圆点 div；数据来自 range 组合（`lvIndSrc`/`lvTrkSrc`/`lvInd`/`lvTrk`/`lvDotInd`/`lvDotTrk`），几何在 `animations.json` 的 `level`。调用 `updateRange()` 让它跟随 stepValue 与禁用态，`updateRange(true)` 直接到位。片段使用绝对定位，必须放在页面内容之前，且假设黑色背景（遮罩是黑色）；离开页面时 `cleanup()` 调用 `stopLevel()`。不是滚动条，两种 API 均可用。

### page-indicator

Compose：`HorizontalPager()` / `VerticalPager()`，作为 Scaffold 兄弟节点。当前展开完整分页演示，不是仅一排圆点。业务用 `openHorizontalPager()` / `openVerticalPager()`。

```
ScreenScaffold {
  TransformingLazyColumn {
    item { Button(onClick = { openHorizontalPager() }, label = { Text("横向分页") }) }
  }
  HorizontalPager()
}
```

底层标记：

```html
<!-- 放在 list 外，业务通过 openHorizontalPager() 进入 -->
<!-- #component page-indicator {} -->
```

无占位参数；模块需另加 `import { pageDots, pagerState } from '../../common/m3.js'`。当前模板是包含示例内容的完整分页演示，不是仅一排圆点。pager 组合负责 pageIndex（从 0 起）、pageCount（至少 1）、dots、worm、窗口与内容过渡字段。横向调用 openHorizontalPager，纵向调用 openVerticalPager；改页数后夹紧索引、重置 pageWindow 并 updatePages。最多六点窗口，拖动达到 25% 提交，区域内分页优先；隐藏清理 pagerTimer。两种 API 均可用。

### time-text

Compose：`ScreenScaffold` 默认注入 `TimeText`。`timeText = false` 可关闭。独立调用 `TimeText()` 或 `ClockPanel()` / `ArcTimeText(status = true)`。

```
ScreenScaffold(timeText = true) { TransformingLazyColumn { item { Text("内容") } } }
```

底层标记：

```html
<!-- 放在 list 外，作为页面顶部时间 -->
<!-- #component time-text {} -->
```

无占位参数。基础状态与时钟提供 tt0–tt4 和顶部字形数据；Pro 直排、round / band Arc。分钟更新，不应另建每秒循环。组件示例 Arc 可在 list-item 内放 `<div class="arc-panel">$[arcTemplate(false)]</div>`；true 版本带状态，使用 clockGlyphs / statusGlyphs。两个 API 均可用；普通字体仍依设备系统。

### scroll-indicator

Compose：`ScreenScaffold` 默认注入。`scrollIndicator = false` 可关闭。`siFrac` 传给 Scaffold 控制拇指比例相关几何。

```
ScreenScaffold(scrollIndicator = true, siFrac = 3) { TransformingLazyColumn { items(items) { item -> Button(onClick = { vib() }, label = { Text(item.label) }) } } }
```

底层标记：

```html
<!-- 放在 list 外 -->
<!-- #component scroll-indicator {} -->
```

无占位参数。基础 setLayout、onScroll 调度负责 siVisible、siSt、siSrc；thumb 长度取内容和视口比例，不可滚动时隐藏。列表必须保留明确高度和 onscroll，不能手写第二份高度表。圆屏弧形、其他直条；两种 API 均可用。

### transforming-list-item

Compose：`TransformingLazyColumn` 的 `item { }` / `items(list) { item -> }`。生成器把子树包进本模板。

```
TransformingLazyColumn {
  items(rows) { item ->
    Button(onClick = { tap(item.label) }, label = { Text(item.label) })
  }
  item { Text(count) }
}
```

底层标记：

```html
<list-item type="tlc" class="li-56" for="{{items}}">
<!-- #component transforming-list-item {"style":"$item.st","content":"<text class=\"t-labelM c-on\">{{$item.label}}</text>"} -->
</list-item>
```

style 默认 `$item.st`；content 必须提供可信标记字符串。基础状态另声明 `items:[{id:'one',label:'一',st:{}}]`、`tlcOn:true`、`tlcBase:-1`。生成布局识别 items 重复项；基础 onScroll 更新可见项的样式。相同 type 的 list-item 需相同结构，两种 API 均可用。

### progress-indicator

Compose：`ProgressIndicator()`、`CircularProgressIndicator()`、`LinearProgressIndicator()`、`SegmentedCircularProgressIndicator()`、`ArcProgressIndicator()`。当前都展开同一进度演示模板；`kind` 由控制器 `nextKind` 切换。

```
CircularProgressIndicator()
```

这些函数已自带 `list-item`，作为 `TransformingLazyColumn` 的直接子节点，不要再包 `item { }`。

底层标记：

```html
<!-- 直接放在 list 内：模板本身已包含 list-item -->
<!-- #component progress-indicator {} -->
```

无占位参数。模块另加 `import { progressImage } from '../../common/m3.js'`。progress 组合要求列表 `id="motionList"`，并保留 type="progress" 供 rowBounds 定位。kind 为 ring、ringThin、ringLarge、indeterminate、seg、segBinary、arcLoading、linear、linearThick、overflow、arc；kindIndex 与 kindLabel 应同步。`setProgress(v)` 触发过渡，`paintProgress(v)` 直接提交，常规值传 0–100，overflow 可传 150。`nextKind()` 切换类型，`toggleAuto()` 开关演示。

滚动／显示钩子负责可见播放；离开页面停止计时器。API 1 弧形加载采用降级，API 2 显式启动 image-animator；部分确定局部弧为项目适配。具体资源采样不是通用 Canvas API。

### alert-dialog

Compose：`AlertDialog()`，Scaffold 兄弟节点。`visible` / `onDismissRequest` / `onConfirm` **不接线**。业务设 `dlgOn`，调用 `dlgCancel` / `dlgOk`。

```
ScreenScaffold {
  TransformingLazyColumn {
    item { Button(onClick = { openDlg() }, label = { Text("确认操作") }) }
  }
  AlertDialog()
}
```

底层标记：

```html
<!-- 放在 list 外 -->
<!-- #component alert-dialog {} -->
```

无占位参数。overlay.css 加 `$[dlgCss()]`；private 声明 `dlgOn:false,dlgOut:false`。业务打开时设 dlgOn，`dlgCancel()`／`dlgOk()` 中完成业务并关闭；退出设 dlgOut，200ms 后撤去 dlgOn 并恢复 dlgOut。overlayBack 优先处理弹层。文案来自固定模板，需要改变时由消费方组合标记，不存在 title/message props。两种 API 均可用。

### confirmation

Compose：`SuccessConfirmationDialog()`。`visible` / `onDismissRequest` **不接线**。调用 `showConfirm` / `hideConfirm`。

```
SuccessConfirmationDialog()
```

底层标记：

```html
<!-- 放在 list 外 -->
<!-- #component confirmation {} -->
```

无占位参数。overlay.css、confirm.css、confirm.js；模块声明 `let cfTimer=null,confirmEpoch=0`，private 声明 cfOn / cfOut 为 false；cfBlobOn / cfIconOn / cfTextOn 已由基础 data 提供。enhanced 时额外提供 `checkFrames:$[frames('check')]`（用 #if enhanced 包围）。

调用 showConfirm；4 秒后自动进入退出，hideConfirm 退出、clearConfirm 立即清理。基础 cleanup 会调用 clearConfirm。容器、图标、文字分阶段，重入有代次检查；basic 对勾淡入，enhanced 使用描画帧。右滑关闭需业务 overlayBack 在 cfOn 时调用 hideConfirm 并返回 true。

### edge-button

Compose：`EdgeButton()`，Scaffold 兄弟节点。`onClick` **不接线**；业务提供 `showConfirm()`（或自己的适配器）。

```
ScreenScaffold(siFrac = 3) {
  TransformingLazyColumn { items(items) { item -> FilledTonalButton(onClick = { vib() }, label = { Text(item.label) }) } }
  EdgeButton()
}
```

底层标记：

```html
<!-- 放在 list 外；列表底部留出 EBH 对应空间 -->
<!-- #component edge-button {} -->
```

无占位参数。edge.css（已含 ebCss）、业务 ebSt（初始可为 `{}`）／基础按压方法；业务须提供 showConfirm（可作为自己的回调适配器，不必实际启用确认层）。模板固定对勾图标。列表留白与 scrim 可参照库的 ebCss / EBH / EBPAD，避免末项被覆盖；两种 API 均可用。

### media-play-pause

Compose 没有独立的 `PlayPauseButton` 函数（调用会报 unknown component）。经 `PlayerScreen` 或底层 `media-play-pause` 标记使用。手写 `.ux.tpl` 仍可用下面绑定。

底层标记：

```html
<!-- 放在 list 外；单独使用时由页面定位 -->
<!-- #component media-play-pause {"ring":"'wavy'"} -->
```

参数均为编译期字符串：shape `'scallop'`（默认）或 `'round'`（圆形，默认配 circle 环）；ring `'wavy'`（默认，连续进度：轨道 + 40 个预挂载段图 + 尾段 / 间隙条，MEDIA.md §3）、`'circle'`（原生 `<progress type="arc">`，≈0 KB）或 `'none'`；steps `40` / `20`（P5 起保留兼容、不再起作用：进度连续）；enhanced 模式下 `ring:'wavy'` 播放时外圈与 scallop 自动以 −36° / 3000 ms（12°/s，24 步）同相逆时针旋转且 12 点进度起点固定、暂停或隐藏时复位；`rotate:'true'` 仍可用于 `circle` / `none` 环的 scallop 旋转。点击调用 mdOnPlay / mdOnPause；按压时 scallop 变为 pill、环淡出（enhanced 经 3 张 Morph 中间帧，basic 直接切换）。两种 API 均可用。

### media-controls

Compose：`MediaButtonRow(left = "back5", right = "fwd30")`。`left` / `right` 会编进绑定。

```
MediaButtonRow(left = "prev", right = "next")
```

底层标记：

```html
<div class="md-at-ctl">
<!-- #component media-controls {"left":"'back5'","right":"'fwd30'"} -->
</div>
```

left / right 取 `prev`、`next`、`back5|back10|back30`、`fwd5|fwd10|fwd30`（播客变体回调 `mdOnSeek(±秒)`），其余参数透传给内部的 media-play-pause。round / pro 横排，band 纵排（播放键一行、两侧键一行）。被按的键宽度 +12 dp、相邻键 −12 dp，按下 100 ms、抬起 450 ms 过渡。上一首在第一首且进度 < 3 s 时应由页面 `mdSetEnabled({prev:false})`。

### media-info

Compose：`MediaInfo(marquee = true)`。`marquee` 会编进绑定。

```
MediaInfo(marquee = true)
```

底层标记：

```html
<div class="md-at-info">
<!-- #component media-info {"marquee":"true"} -->
</div>
```

marquee 默认 `'false'`：溢出时省略号 + 右侧 8 dp 渐隐（官方 TextMediaDisplay）；`'true'` 时标题溢出改用原生 `<marquee>`（64 dp/s、停 4 s、间距 96 dp、两侧渐隐，官方 MarqueeText），副标题保持省略号。API 1 无文字测量，溢出按字宽表估算。`mdSetInfo('loading')` 显示两条脉冲占位，`mdSetInfo('none')` 显示「未在播放」。


### media-settings

Compose 没有独立的 `SettingsRow` 函数。经 `PlayerScreen` 的设置行或底层标记使用。

底层标记：

```html
<!-- #component media-settings {"left":"'output'","right":"'more'"} -->
```

left：`output`（耳机 / 手表 / 未连接 + 音量徽章）/ `volume`（无徽章的音量键）/ `none`；right：`more` / `none`。点击分别触发 `mdOnOutput` / `mdOnMore`。`mdSetOutput` 切换图标；`mdSetVolume` 更新徽章（静音 / 减 / 加）。详见 [MEDIA.md §7.2](MEDIA.md)。

### media-volume-level

Compose 没有独立的 `VolumeLevelIndicator` 函数。经 `PlayerScreen` 的 `level` 开关或底层标记使用。

底层标记：

```html
<!-- #component media-volume-level {} -->
```

无参数。round 画弧形电平，pro / 手环画直条。由 `mdShowVolume` / `mdSetVolume(v,true)` 显示，2.5 s 后淡出。通常经 `media-player` 的 `level` 开关引入，不必单独放置。

### media-player

Compose：`PlayerScreen`。当前会编 `marquee` / `left` / `right`；`settings` / `level` 走模板默认。全屏页，不要再包 `ScreenScaffold` 列表。

```
fun Player() {
  PlayerScreen(marquee = true, left = "prev", right = "next")
}
```

底层标记：

```html
<!-- #component media-player {"marquee":"true","settings":"true","level":"true"} -->
```

组合电平 + media-info + media-controls + media-settings + TimeText。常用绑定：`settings` / `level`（默认 true）、`settingsLeft` / `settingsRight`、以及透传给控制行的 `left` / `right` / `ring` / `steps` / `rotate` / `marquee`。推荐用 `mdSetState` 切换官方各状态。

### volume-screen

Compose：`VolumeScreen(content = "device")`。`content` 编进绑定。onInit 调 `volSetup`，pageShow / pageHide 调 `volShow` / `volHide`。

```
fun Volume() {
  VolumeScreen(content = "device")
}
```

底层标记：

```html
<!-- #component volume-screen {"content":"'device'"} -->
```

Horologist VolumeScreen：androidx Stepper（上 VolumeUp、下 VolumeDown，primaryContainer 胶囊 60×48 dp，0 / 最大值时对应键禁用）+ 常显电平（round 72° 弧，pro / 手环 6 dp 直条）+ 内容槽。`content`：`'device'`（DeviceButton：primary 填充、onPrimary 粗体名称，最多两行省略；手环不显示图标、名称单行省略、字号 13/16、外边距 18 dp）或 `'label'`（「音量」）。步数由 `volSetup({max})` 配置，默认 0–10。按压 / 长按连发（500 ms 后每 60 ms）沿用 Stepper，经 range.js 的 `rangeChanged` 钩子回到本组件。放在页面根 `<div class="page">` 内，不与 media-player 同页。

### media-actions / media-queue / media-output-picker（P4）

Compose：`MediaColumn { PlayerScreen(..) DemoTap() MediaActions() MediaQueue() }`，单独的输出选择页写 `MediaColumn { MediaOutputPicker() }`。`MediaColumn` 编成**一条纵向 `<scroll>`**：第一屏是完整播放页（电平、ScrollIndicator、TimeText 留在 scroll 外，播放页自身不再画 TimeText / 电平），下面接 Horologist `EntityScreen` 的头部、按钮行与队列（Wear OS 媒体应用的「播放页下滑」）。注入 media-list 组合（media-list.css / head / data / methods）。

包含 PlayerScreen 的 MediaColumn 在播放页隐藏 ScrollIndicator；向下滚动至少半屏进入操作区 / 队列时淡入（178 ms），返回播放页时淡出（412 ms）。ScrollIndicator 位于右侧的小型容器内，不遮挡播放页控件。单独的输出选择页仍使用原有的 ScrollIndicator。

```
fun Player() {
  MediaColumn {
    PlayerScreen(marquee = true, left = "prev", right = "next")
    MediaActions()
    MediaQueue()
  }
}
```

底层标记（放在 `<scroll class="ml-scroll" scroll-y="true" onscroll="onScroll"><div class="ml-col">` 内）：

```html
<!-- #component media-actions {} -->
<!-- #component media-queue {"header":"false"} -->
<!-- #component media-output-picker {} -->
```

- **media-actions**：居中两行头部（titleMedium / labelMedium 粗体，单行省略）+ 3 个 IconToggleButton（点赞 / 随机 / 循环；未选中 surfaceContainer + onSurface 描边图标、选中 primary + onPrimary，循环 off → all → one 三态）+「接下来播放」Card（queue_music 图标，手环不画图标；内容 2 行省略）。`maSet({title,artist,liked,shuffle,repeat,next})`；回调 `maOnLike(b)`、`maOnShuffle(b)`、`maOnRepeat('off'|'all'|'one')`、`maOnNext()`。点按先本地切换再回调。
- **media-queue**：`PlaylistStreamingScreen` 的 FilledTonalButton 列表（曲名粗体单行省略 + 歌手次要文字，可选 24 dp 封面，手环不画封面）。`header:true` 额外画头部。`mqSetItems([{id,title,artist,art?}],currentId,highlight)`、`mqSetCurrent(id)`（highlight 关时不重建列表）。highlight 为 true 时，当前曲目为 filled primary，并在曲名 / 歌手左侧显示 onPrimary 色的波形（graphic_eq）图标，文字区相应缩短，超长仍单行省略；当前曲目有封面时以波形图标代替封面。四种布局均显示该图标；回调 `mqOnItem(id,index)`。
- **media-output-picker**：Wear M3 原语重建的系统输出面板（官方是闭源 Settings `MEDIA_OUTPUT` 面板）：ListHeader（最多 2 行）+ 每台设备一个 Button（当前设备 filled primary + 「当前」次要文字，其余 filledTonal；类型 phone / watch / headphones / speaker / bluetooth 对应 Material Symbols 图标，手环不画图标、名称单行，手表名称 2 行）+ bodySmall 脚注。`opSetup({title,devices:[{id,name,type,current}],footnote})`；回调 `opOnSelect(id)`。**Vela 不能枚举或切换音频输出**，列表由应用提供，选中只发回调。
- 行高：`mlLayout(extraTop[],nQueue,{actions,header})` 给出 scroll 内各行 px 高度，交给 `setLayout()`（ScrollIndicator）。先 `setLayout` 再 `maSet` / `mqSetItems` / `opSetup`（setLayout 会重置按压反馈表）。
- 按压：按钮行是 IconToggleButton animatedShapes（未选中 CornerFull、选中 shapes.medium 18 dp、按下 shapes.small 8 dp；按下 fastEffects 3800、抬起 defaultSpatial 700 取临界阻尼），队列 / 输出项是 Button 挤压（见下节 sqPress），卡片为 8 % 透明度状态层。

## 按压挤压 sqPress

`sqPress(id, r0, r1[, kIn, kOut])` 代替 `press(id)`：容器圆角从 r0（px，CornerFull）按临界阻尼精确解过渡到 r1（px，`shapes.small` 8 dp），抬起回到 r0；默认刚度 12600 / 260（IconButtonDefaults.animatedShapes 的 fastSpatial.faster(200) / slowSpatial）。`sqRest(id, r0)` 在静止时改目标圆角（切换按钮选中态）。`.m3.tpl` 的 Button / IconButton 族、`button` / `icon-button` 模板、媒体设置行、音量页设备键、P4 按钮都已接入；手写模板把 `ontouchstart="press(id)"` 换成 `ontouchstart="sqPress(id,$[dp(26)],$[dp(8)])"`，并让该元素的 `style` 读 `feedback[id]`。Wear M3 源码里只有 IconButton / TextButton / IconToggleButton 带 pressedShape；Button 与 SettingsButton 的挤压是按需求统一套用的【适配】。

## 常见接入问题

- **只显示静态图，没有状态变化**：`.m3.tpl` 确认用到了对应函数（才会注入控制器）；手写 `.ux.tpl` 确认 head／data／methods 都已引入。业务状态已声明；不要覆盖合并后的 `onMotionFrame` 而不调用库段。
- **返回或退出后仍播放**：保留基础清理；`.m3.tpl` 已合并 `pageHide`／`pageDestroy`。播放器显式 stop，不能仅隐藏图片。
- **生成成功但运行时报字段不存在**：生成器不检查运行时字段；按本页契约检查 private、回调和 list type。
- **Compose 回调没有效果**：0.1 只有 Button 族的 `onClick` 接到 lambda。Switch / Slider / Stepper / Dialog / EdgeButton 仍走控制器方法，见上文函数表。
- **想修改数值范围或固定文案**：0.1 部分模板是既定控制器结构，需要在消费端组合自己的标记与状态逻辑；不是只改一个属性就获得通用组件。
- **看见原始 `$[...]` 或 `#include`**：你可能只调用了 componentSource，或没有对消费模板执行 generate。
