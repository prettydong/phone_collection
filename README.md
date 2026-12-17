# 经典手机收藏

用 Three.js 复刻的 20 款经典手机。按机身轮廓、材料、开合结构和输入方式选取，顺序为设计选集。默认展示红白色 Nokia 5300 XpressMusic。

[在线体验](https://phone-collection.hfut-hzd.chatgpt.site/) · [全部机型](https://phone-collection.hfut-hzd.chatgpt.site/#gallery) · [GitHub 源码](https://github.com/prettydong/phone_collection)

[材质与装配复核](docs/fit/recheck.html#aura) · [W550i 专项对照](docs/fit/recheck.html#w550i) · [20 款精修前后对照](docs/visual-review.html) · [查看制作记录](docs/replication.md)

![20 款手机的整机效果](docs/collection.png)

## 打开收藏页

- **离线**　先运行 `npm ci` 和 `npm run build`，再用支持 WebGL 2 的浏览器打开 `dist/index.html`。模型、缩略图、着色器和播放器都在这个文件内。
- **本地开发**　在项目根目录依次运行 `npm ci` 和 `npm run dev`，打开 Vite 提示的地址。文中的本地工具链接使用 5175 端口，可运行 `npm run dev -- --port 5175`。运行 `npm run build` 更新离线文件。
- **制作记录**　[5300 XM 的六轮修改和复查方法](docs/replication.md) 记录了参考照片的使用、机构定位、接口开孔、键帽字形、LCD 分层、光学模拟和推条浮空问题的修复。

## 机型介绍

右侧介绍跟随当前机型切换。上市价格采用当年国内人民币报价，点击价格可查看原始报道，渠道和版本见价格下方。综合评分、三项分数、销量参考与原厂系统直接展示。展开「尺寸与屏幕」可查看机身尺寸和主屏分辨率。详见[逐机上市资料与出处](docs/launch-history.md)。点击介绍下方的按钮可直接看对应的部件特写。「×」收起介绍，点「介绍」重新打开。窄屏默认收起。年代按展示版本标注，机身尺寸为约值，滑盖和翻盖机按合拢状态记录。尺寸不含部分凸起，屏幕像素按展示方向排列。

外观与规格依据下表的逐机文档。尺寸另参考 [Nokia 5300 馆藏资料](https://museumofeveryth.ing/mobilephones/nokia-5300-xpressmusic-2006/) 和 [W800i 同期评测](https://www.ocworkbench.com/2005/sonyericsson/w800i/review/w800i-1.htm)。年代及产品背景参考 [诺基亚 2004 年第一季度报告](https://www.nokia.com/system/files/files/q1-2004-earnings-release-pdf.pdf#page=4)、[7280 时尚系列发布记录](https://www.globenewswire.com/news-release/2004/09/09/1846610/0/en/RED-BLACK-WHITE-DISTINCTLY-BOLD.html)、[诺基亚 2007 年第四季度报告](https://www.nokia.com/system/files/files/q4-2007-earnings-release-pdf.pdf#page=15)、[索尼爱立信产品回顾](https://www.sony.com/en/SonyInfo/IR/library/presen/other/pdf/2011/20111027_02E.pdf#page=4)、[V70 馆藏](https://collection.sciencemuseumgroup.org.uk/objects/co8400209)、[A1200 发布记录](https://www.webwire.com/ViewPressRel.asp?aId=11004)、[Bold 9000 馆藏](https://www.museumofeveryth.ing/mobilephones/blackberry-bold-9000-2008/) 和 [KG90 中国上市报道](https://tech.sina.com.cn/mobile/n/2006-04-13/2210903038.shtml)。

## Symbian 实机固件演示

在线版提供 20 款机型的 3D 展示，不包含实机固件。使用模拟器时，请准备自己的固件并在本机运行。

在 Mac 上首次构建后可双击 [启动 Symbian.command](启动%20Symbian.command)，或运行 `npm run dev -- --port 5175`。打开 [5700 机身](http://127.0.0.1:5175/?phone=5700) 或 [N95 机身与 N95 固件](http://127.0.0.1:5175/?phone=n95&symbian=n95)。内核与固件按需加载，菜单图标会在固件初始化后陆续显示。

- 页面默认只展示原机，网址中的 symbian 参数仅预选固件。在任一机型点 **Symbian** 即可启动功能表，默认使用 Nokia 5320 固件。要换固件，点右上角「操作说明」里的「选择固件与应用」。也可「打开应用列表」单独启动 Calculator 等程序，或添加 SIS / SISX。应用列表只表示固件已注册这些程序，兼容性需逐个验证。
- 用方向键、Enter、数字键、F1 / F2（软键）、M（菜单）、Backspace（清除）操作。机身已有的数字键可输入，5300、5700、N95、7610、N-Gage QD 的导航区另有按键映射。模拟期间拖动可旋转，空格仍控制机身机构。再次点击顶部的 Symbian 即可结束模拟，恢复原机展示。本次会话的修改随退出丢弃。
- 20 款手机共用一台运行中的虚拟设备，切换机身不会换固件。屏幕按原比例缩放，圆屏内接显示，低分辨率机型的文字会缩小。原机使用 Symbian 的有 5700、7610、N95、N-Gage QD，其余为跨机型演示。悬停在顶部的 Symbian 按钮可查看固件和演示类型。没有接入真实通话、相机或外部网络。
- 已验证 5320、N95 功能表及计算器。5320 可选实验性系统启动，部分图标缺失。该 N95 固件的系统启动流程缺少 sysstart.exe，直接启动功能表可用，部分中文显示为方框。N-Gage QD 固件能初始化但没有枚举出应用，需另提供兼容 SIS，安装效果尚未验证。内核自带的版本水印会遮住部分软键文字。

### 运行文件与来源

- [EKA2L1 Web 源码](https://github.com/zixing131/EKA2L1-WEB) 和 [上游 Web 构建](https://eka2l1.zixing.fun/) 由 zixing 维护，项目使用构建 `3f842c4285dc`。见 [来源与改动](public/eka2l1/SOURCE.txt)、[AGPL v3](public/eka2l1/LICENSE)、[校验值](public/eka2l1/SHA256SUMS)。本项目为 boot.js 增加了临时磁盘选项。
- 本机固件单独存放在 `~/Library/Application Support/phone_collection/symbian/`。来源为 Internet Archive 的 [5320](https://archive.org/details/5320_20210419)（5320.rom、5320.rpkg）、[N95](https://archive.org/details/symbian-os-roms_202407)（n95.rom、n95.rpkg）和 [N-Gage QD](https://archive.org/details/symbian-firmware-dumps)（ngage.rom）。Vite 仅对本机同源请求提供这几份文件。也可手动选择自己的文件，参见 [EKA2L1 设备安装说明](https://eka2l1.github.io/quickstart/basic/installdevice/)。
- 构建后保留 `dist/eka2l1/` 目录。模拟器需要 WebGL 2、SharedArrayBuffer、localhost 或 HTTPS，以及响应头 `Cross-Origin-Opener-Policy: same-origin` 和 `Cross-Origin-Embedder-Policy: require-corp`。开发和预览服务已配置。固件不进入 dist，直接双击 HTML 仍可使用原离线展示。
- 在运行中的本机 Vite 页面用 Playwright CLI 执行 `run-code --filename=tools/check-symbian.js`，可验证功能表输入、20 台机身沿用一个画面源、移动布局和退出恢复。
- 用 `run-code --filename=tools/check-symbian-latency.js` 测按键延迟。在 1440 × 900 的 5700 页面上，用机身方向键和电脑方向键各测 6 次。每次按住 85 毫秒。返回的 sent、blit、draw 分别是从按下到发送扫描码、复制新画面、向 WebGL 提交绘制的毫秒数中位值，不含显示器刷新耗时。

## 机型和复刻记录

| 机型 | 主屏可见列 × 行 | 可以试的动作 | 记录与参考资料 |
| --- | --- | --- | --- |
| [Nokia 5300 XM](https://phone-collection.hfut-hzd.chatgpt.site/) | 240 × 320 | 推开滑盖，按音乐键，安装 3.5 mm 转接头 | [5300](docs/phones/5300.md) |
| [Nokia 5700 XM](https://phone-collection.hfut-hzd.chatgpt.site/?phone=5700) | 240 × 320 | 转动下半部，切换数字键、自拍镜头和音乐键 | [5700](docs/phones/5700.md) |
| [Motorola RAZR V3](https://phone-collection.hfut-hzd.chatgpt.site/?phone=v3) | 176 × 220 | 合盖看外屏时钟，展开后试按蓝光金属键盘 | [V3](docs/phones/v3.md) |
| [Nokia N95](https://phone-collection.hfut-hzd.chatgpt.site/?phone=n95) | 240 × 320 | 双向滑盖切换横屏播放器，拨动镜头盖 | [N95](docs/phones/n95.md) |
| [Sony Ericsson W800i](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w800i) | 176 × 220 | 按 Walkman 键，转至背面拨动镜头保护片 | [W800i](docs/phones/w800i.md) |
| [LG KG90 Chocolate](https://phone-collection.hfut-hzd.chatgpt.site/?phone=kg90) | 176 × 220 | 滑开点亮红色触控标记，查看收纳在上盖背面的镜头 | [KG90](docs/phones/kg90.md) |
| [Motorola AURA R1](https://phone-collection.hfut-hzd.chatgpt.site/?phone=aura) | 圆屏直径 480 | 旋开蚀刻金属盖，在背面齿轮窗点按观察传动 | [AURA](docs/phones/aura.md) |
| [Nokia 7610](https://phone-collection.hfut-hzd.chatgpt.site/?phone=7610) | 176 × 208 | 沿扇形键盘拨号，翻面观察红黑羽纹 | [7610](docs/phones/7610.md) |
| [Nokia 8800 Arte](https://phone-collection.hfut-hzd.chatgpt.site/?phone=8800) | 240 × 320 | 推开金属滑盖，轻点下方饰板查看时钟 | [8800](docs/phones/8800.md) |
| [BlackBerry Bold 9000](https://phone-collection.hfut-hzd.chatgpt.site/?phone=bold) | 480 × 320 | 在弧形全键盘上输入字母，翻看皮纹背盖 | [Bold](docs/phones/bold.md) |
| [Sony Ericsson W550i](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i) | 176 × 220 | 旋转面板露出数字键，查看两侧音箱 | [W550i](docs/phones/w550i.md) |
| [Nokia 7280](https://phone-collection.hfut-hzd.chatgpt.site/?phone=7280) | 208 × 104 | 点两侧转动拨轮，中键确认数字，拉出红色内芯 | [7280](docs/phones/7280.md) |
| [Sharp 903SH](https://phone-collection.hfut-hzd.chatgpt.site/?phone=903sh) | 240 × 320 | 屏幕旋转后向外合拢，横屏取景并试按快门 | [903SH](docs/phones/903sh.md) |
| [Nokia N-Gage QD](https://phone-collection.hfut-hzd.chatgpt.site/?phone=ngage) | 176 × 208 | 按方向键切歌，翻开槽盖抽出 MMC 卡 | [QD](docs/phones/ngage.md) |
| [初代 iPhone](https://phone-collection.hfut-hzd.chatgpt.site/?phone=iphone) | 320 × 480 | 触屏拨号，点击 iPod 图标，按圆形主键返回 | [iPhone](docs/phones/iphone.md) |
| [Sony Ericsson T610](https://phone-collection.hfut-hzd.chatgpt.site/?phone=t610) | 128 × 160 | 斜看 STN 屏幕色彩，检查银黑接缝 | [T610](docs/phones/t610.md) |
| [Motorola V70](https://phone-collection.hfut-hzd.chatgpt.site/?phone=v70) | 96 × 64 | 旋开银色面盖，查看圆窗和蓝光键盘 | [V70](docs/phones/v70.md) |
| [Nokia 3310](https://phone-collection.hfut-hzd.chatgpt.site/?phone=3310) | 84 × 48 | 点亮绿色单色屏，分开后盖、电池和机身 | [3310](docs/phones/3310.md) |
| [Sony Ericsson K800i](https://phone-collection.hfut-hzd.chatgpt.site/?phone=k800i) | 240 × 320 | 拨开镜头滑盖，查看 M2 卡槽 | [K800i](docs/phones/k800i.md) |
| [Motorola A1200 明](https://phone-collection.hfut-hzd.chatgpt.site/?phone=a1200) | 240 × 320 | 掀起透明翻盖，抽出手写笔，试用触屏拨号 | [A1200](docs/phones/a1200.md) |

## 材质与零件配合

[逐台对照送审图与修订图](docs/fit/recheck.html#aura) · [最初三轮](docs/fit/index.html#aura) · [查看活动件间隙](http://127.0.0.1:5175/tools/inspection.html) · [同尺度看两款手机](http://127.0.0.1:5175/tools/size.html?id=w550i&other=5300) · [检查合盖透光](http://127.0.0.1:5175/tools/seams.html)

前 36 轮均使用 agy 的 Gemini 4 Neon High 分四组核对全部 20 款。第 16 轮曾遇五小时额度限制，额度刷新后已用原始送审图补齐另外三组。根据照片和网格核实意见，再修改模型、重新渲染。对照页可切换机型、检查角度和修改前后的版本。点击图像可放大。点「拖动分界线对比」可在同一位置切换原图和模型，支持拖动、键盘和触摸。[直接看 W550i 对照](http://127.0.0.1:5175/docs/fit/recheck.html?split=1#w550i)。离线查看时请保留整个 `docs/fit` 目录。

W550i 增设[旋开](docs/fit/recheck.html#w550i/0)、[合上](docs/fit/recheck.html#w550i/1)、[旋转中](docs/fit/recheck.html#w550i/2)三组连续版本。还可以直接进入[背面](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#compare-back)、[侧视](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#compare-side)和[亮灯实拍](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#compare-light)。观察按键时，先对比三列键帽和 U 形件，再看软键、导航环、挂绳孔与上盖的相对位置。可在 [3D 页面](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#compare)放大旋转或切换到[后摄组件](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#jack)和[可翻开的 FastPort 胶盖](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#top)。

[W550i 暗处键盘](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i&night=1#keypad) · [5300 转接头剖面](http://127.0.0.1:5175/tools/plug.html) · [屏幕视角与色阶](http://127.0.0.1:5175/tools/panel-sweep.html?id=5300)

## 逐机视觉复核

打开 [逐机对照页](docs/visual-review.html) 可并排查看原机参考、上轮和本轮渲染。中栏可回看初版、首轮精修、复审版和上轮，右栏的「息屏」可与未亮屏的样机对照。按左右方向键换机，点图放大。对照页内嵌 127 张图片，可单独离线查看。若要从文件直接跳转到 3D 模型，请保留项目的 `docs` 和 `dist` 相对目录。

首轮由不同的智能体分机型核对实拍。本轮用 agy 的 Gemini 4 Neon（High）逐台复审，再按照片和规格筛选修订建议。见 [Neon 审核与处理记录](docs/neon-review.md)。参考样机的语言、运营商及使用痕迹与渲染可能不同。各机型文档列出了依据、修订和未测量的细节。

## 7280 的布标

[织标与原图](https://phone-collection.hfut-hzd.chatgpt.site/?phone=7280#compare-tag) · [放大织纹](https://phone-collection.hfut-hzd.chatgpt.site/?phone=7280#adapter) · [设计来历与建模记录](docs/phones/7280.md)

上沿的布标是原机时尚系列标志。点整机上的布标即可放大，点「原图」查看对应的拨轮近照。切换「握垫」或「背面」，可核对滑盖的接缝和白色饰线如何绕过壳体。

## 原图对比

点击右上角的「原图」，可在并排、划线对比和只看原图之间切换。宽度不超过 550 像素时按钮在底部配色和播放键之间。也可以在机型网址后加 `#compare` 直接打开，例如 [W800i 对比](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w800i#compare)。

- [划线对比](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i&split=1#compare-2)时拖动竖线检查两侧对应位置。键盘方向键可微调分界，滚轮或双指放大后拖动画面同步平移。
- 左侧是真机实拍或产品图，右侧用当前配色独立渲染同款模型。点 3D 栏标题旁的色块可以单独切换对照配色，不影响整机。5700 音乐键角度在默认设置下按实拍显示炭黑版，按键灯和音乐库内容分别渲染。可切换照片的机型在下方提供不同视角。宽机型在窄屏上改为上下对照。
- 用滚轮、双指捏合或加减键同步放大。放大后拖动照片可同时平移两侧，拖动模型只改变角度。「还原」或双击可恢复预设。「只看原图」显示未裁切的完整图片，点「并排对比」返回。按 Esc 退出。
- 53 张本地参考图对应 20 款机型的 57 种对比视角。并排时按机身大致对齐，照片的版本、语言、磨损、屏幕内容和光照可能与模型不同。[来源与署名](docs/references.md)也可在对比页下方打开。

## 操作

点击「全部机型」按机身形态筛选，或搜索品牌、型号及设计特征。比如搜索「黑莓」「齿轮」「口红」后按回车可直接跳转。左侧缩略图可滚动，窄屏上可左右滑动顶部的缩略图条。整机状态按 Page Up 和 Page Down 切换相邻机型。

拖动、方向键旋转，滚轮、双指捏合或加减键缩放，双击背景或按 Home 重置视角。点击屏幕、空格键或底部第一个按钮切换当前机型的机械状态。右上角的信息按钮列出各机型的特色操作。

点击右上角的屏幕、键盘或放大镜进入特写。[屏幕特写](https://phone-collection.hfut-hzd.chatgpt.site/?phone=w550i#lcd)可比较正视、侧视、俯视和仰视。点「息屏」只关闭显示，仍能转动手机看反光。再点「亮屏」或返回整机即可恢复。带背光的机型可切换按键灯光。点月亮可调暗环境反射并打开键灯，随后可以独立开关背光。在返回整机时恢复正常照明。按 Esc 或「返回整机」恢复原姿态。网址末尾的 `#lcd`、`#keypad`、`#navigation`、`#top`、`#jack`、`#adapter` 分别指向六个特写，后三项按机型展示不同部件。

数字键输入演示号码，Backspace 退格，Esc 清空。右下角的播放键控制三段本地合成旋律。切换机型时，正在播放的音乐会继续，拨号内容会清空。原机展示模式下屏幕时间和日期固定，能操作的功能限于展示内容，无真实拨号、拍摄或系统联网。

## 项目结构

- `src/collection.js` 注册机型，`src/handsets/` 存放各台手机的装配、外壳、键盘与交互定义。5300 的原始装配保留在 `src/model.js`。
- `src/parts.js`、`src/openings.js`、`src/ports.js` 提供截面放样、开孔和插座结构。
- `src/display.js`、`src/lens.js`、`src/handset.js` 负责面板与外窗。`src/lcd.js` 和 `src/screens.js` 在各自分辨率下绘制界面。
- `src/gallery.js` 和 `src/gallery.css` 管理缩略图、分类和搜索，`src/dispose.js` 在切换机型时释放图形资源。
- `src/main.js`、`src/viewer.js`、`src/studio.js`、`src/music.js` 负责切换、交互、布光和声音。`tools/` 提供缩略图渲染与操作检查。

所有机型按公开照片和规格做外观复刻。几何尺寸、机构内部、灯光、色彩和液晶响应均有估算，部分配色为额外设计。合影按展示高度排版，各机型之间不共用实物比例尺。
