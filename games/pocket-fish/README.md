# 水间钓记 · Stillwater

本地运行的裸眼 3D 钓鱼游戏。启动后直接站在木钓台边，略微斜俯水面。右上角的「钓场手札」可切换水域、打开水族馆和查阅图鉴。

## 开始垂钓

双击 `dist/index.html` 即可用桌面 Chrome 游玩。单文件包含 Three.js、场景、插画、双瞳定位模型和程序化音效。iOS/iPadOS 16+ 与 macOS 13+ App 通过 WKWebView 加载相同资源，摄像头、游戏控制器及触觉反馈由 Swift 接入。

1. 点右上角眼睛开启探头，首次使用时允许访问前摄。先正对屏幕稍停，再缓慢左右移动。留意荷叶边缘露出的鱼身，以及浅鱼和底石之间的错位。也可以用右摇杆、双指拖动或 Alt + 拖动观察，双击水面回中。
2. 在水面选择落点和拟饵水层，按住「抛竿」蓄力后松手。鱼会游近拟饵。浮漂轻点时等待，黑漂时按下「扬竿」。
3. 遛鱼时朝冲刺反方向控竿。间歇收线，让张力维持在绿色区间。上岸后可查看单尾重量、体长、星级和纪录。
4. 在水族馆投喂并观察已捕获的个体。收藏保存在当前 App 或浏览器的本机存储中。浏览器打开单文件时，保持文件位置和浏览器用户配置一致有利于保留存档。

## 操作

| 动作 | 手柄 | 触控 / 鼠标 | 键盘 |
| --- | --- | --- | --- |
| 选落点、遛鱼控竿 | 左摇杆 / 十字键 | 点水面，遛鱼时拖动左下控竿区 | 方向键 / WASD |
| 蓄力抛投、扬竿刺鱼 | A / ✕ | 按住主按钮后松开，黑漂时点按 | 空格 |
| 收线 | RT / R2 线性扳机，或旋转右摇杆 | 按住「收线」 | 按住 R |
| 轻抖、切换水层 | X / □、Y / △ | 「轻抖」、水层按钮 | X、Y |
| 前后钓场 | LB / RB | 在手札里选钓场 | Q / E |
| 水族馆、投喂 | Select、A | 手札「水族馆」、「投喂鱼食」 | Tab、空格 |
| 打开手札、收竿或返回 | Start、B / ○ | 手札、收竿、关闭 | H、Esc |
| 手动探头、回中 | 右摇杆、按下右摇杆 | 双指或 Alt 拖动、双击回中 | C 回中 |

Web 端使用标准 Gamepad 映射及双马达接口。原生端优先读取扩展手柄配置，分别向支持左右握把触觉的控制器发送强弱脉冲。PC 模式、手柄固件和操作系统决定设备实际暴露的按键与马达能力。Switch 和部分 8BitDo 型号依照系统映射使用相应的面键位置。

## 四个水域

| 钓场 | 地标 | 水中生物 |
| --- | --- | --- |
| 荷塘锦鲤池 | 荷叶、粉莲、沉木 | 锦鲤、金鱼、草龟 |
| 溪谷鳟鱼湾 | 临水蕨叶、卵石与溪岸 | 虹鳟、大口黑鲈、河蟹 |
| 珊瑚海湾 | 海扇、珊瑚礁与海星 | 小丑鱼、蝶鱼、海龟、礁蝠鲼 |
| 星空深海码头 | 灯火木栈桥与沉箱 | 水母、灯笼鱼、金枪鱼、稀有大白鲨 |

## 构建与安装

本机工程中已备好锁定的构建依赖。新开发机用 Node.js 22+ 和 npm 执行 `npm ci` 后可修改、打包。已有单文件时，Xcode 也可直接使用 `dist/index.html` 进行离线构建。原生构建使用已选定的 Xcode 与对应 SDK。

```bash
cd /Users/summer/Projects/pocket-fish-3d
node bundle.mjs
./scripts/build-macos.sh --run
./scripts/build-ios.sh --install
```

最后一行会自动识别唯一连接的实体 iPad。多台设备或安装到 iPhone 时，用 `xcrun devicectl list devices` 查出 UDID，再用该 UDID 替换 `--install`。脚本会构建 Release、签名、安装并启动。换开发者账号可设置 `DEVELOPMENT_TEAM` 或在 Xcode 中选择团队，同时使用该团队可签名的 Bundle ID。仅做无签名构建可运行 `UNSIGNED=1 ./scripts/build-ios.sh`。

| 产物 | 用途 |
| --- | --- |
| `dist/index.html` | 离线浏览器游戏 |
| `dist/PocketFish-iOS.ipa` | 已由开发团队签名的设备安装包 |
| `dist/PocketFish-macOS.zip` | 解压后打开 PocketFish.app |
| `qa/captures/`、`qa/native/` | Chrome 验证画面、测量报告和原生设备画面 |

## 工程与验证

- `web/game.js`、`web/swimming.js`、`web/water-space.js` 管理鱼群、三维游径、水层、拟饵、咬钩、手柄博弈与存档。鱼在水域坐标里游动，方向由自身游速、转弯和升沉决定。
- `web/scene.js`、`art-*.js`、`fish-models.js` 绘制水面、河床、水草、体积鱼模、鱼线与动态涟漪。屏幕玻璃定义为 Z=0，镜头按眼位构造离轴投影。看向同一个世界点时，玻璃上的木沿位置固定，水中越深的物体具有越大的相对视差。
- `iPad/App/FaceCapture.swift`、`macOS/App/FaceCaptureMac.swift` 使用 Vision 逐帧定位双眼。支持的相机格式请求 60 Hz，超广角 iPad 前摄使用最高 1.65× 硬件裁切。`web/head-tracking.js` 以校准时瞳距归一化，再进行自适应滤波。实际关键点更新率受设备、光照和 Vision 耗时影响。
- `native/` 提供摄像格式选择、手柄接入与 WKWebView 桥接。`bundle.mjs` 和 `iPad/bundle-game.sh` 将资源内嵌，摄像画面在本机分析。
- `web/audio.js` 用 Web Audio 合成流水、抛投、鱼讯、渔轮和上岸音效。首次交互后启用声音。

```bash
node --test qa/*.test.mjs
node bundle.mjs
node qa/browser-camera.mjs
node qa/play.mjs
```

浏览器端到端测试需要已安装的桌面 Chrome。Playwright 断网打开本地 HTML，经页面输入完成抛投、刺鱼、遛鱼、入馆、投喂与重载，保存各钓场和操作截图。双瞳测试使用一段由公开肖像生成的移动视频，经过正常相机读取、瞳孔定位和校准路径。

### 复用与素材

原生双眼定位、One-Euro 滤波、离轴投影、手柄标准映射和单文件构建参考同机已验证的 toy-claw-park 工程。网页双瞳检测使用 Nenad Markuš 的 pico.js、lploc.js 和本地模型，来源见 `web/vendor/NOTICE.txt`。Three.js 的许可证与第三方说明已随 HTML 分发。四张钓场手札封面及四种代表鱼插画由内置 ImageGen 生成，位于 `web/assets/`。水面中的生物、钓具与环境均为实时 3D 模型。
