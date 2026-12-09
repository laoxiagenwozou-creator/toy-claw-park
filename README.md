# 宝贝游戏乐园 · 四合一离线游戏盒（基于 Toy Claw Park）

现已将 4 款离线儿童启蒙游戏合并进同一仓库与同一个 iPad App（`宝贝游戏乐园`，只占用 **1 个** Apple 免费开发者名额！），启动先进入一级主菜单 [hub/Launcher.html](hub/Launcher.html)，游玩中可随时点击可拖动的悬浮 **「🏠 换游戏」** 按钮返回主菜单切换游戏，且每款游戏拥有独立的本地存储隔离源、互不冲突：

1. **🧸 口袋抓娃乐园（Toy Claw Park）**：仓库根目录 `web/` — 72 关裸眼 3D 抓娃娃机（436 款 3D 玩具）。
2. **🍽️ 布鲁伊的魔法餐厅（Bluey's Backyard Bistro）**：`games/bluey-bistro/` — 16 关布鲁伊做菜英语点数大冒险 + 89 条微软 Edge Neural 离线配音。
3. **🎣 水间钓记（Pocket Fish 3D）**：`games/pocket-fish/` — 裸眼 3D 立体池塘钓鱼。
4. **🚜 小小挖掘家（Little Digger）**：`games/little-digger/` — 36 关中文工程车森林小镇大建造。

---

## 口袋抓娃乐园（Toy Claw Park）

一款离线运行的 **多主题裸眼 3D 抓娃娃机**，提供 **macOS 原生桌面版** 与 **iOS / iPadOS 原生版**（同时支持打包为跨平台离线单文件 HTML）。内置 **72 台首尾相连的立体主题机台**、**436 款 3D 玩具模型**、60Hz 摄像头三档可调裸眼 3D 视角追踪、蓝牙/USB 游戏手柄操控、取物口 72 层收藏书架（支持一键收入墙里）、任务语音图卡、72 枚镭射通关纪念牌以及家长投币/抓中率与分级启蒙学习模式。

---

## 核心特性

- **裸眼 3D 离轴透视（macOS / iOS / iPadOS）**
  - 原生调用本机前置摄像头与 Apple Vision **60Hz 真实双眼中点 + 瞳距（IPD）追踪**（所有检测均在本地完成，不保存、不上传任何画面）。
  - iPad 超广角前摄自动做硬件视野裁切；「视角」菜单内置 **标准 / 增强 / 超强** 三档裸眼 3D 灵敏度，小朋友只需轻轻偏头就能体验超大范围的立体视差。
  - 可在机台底部「视角」菜单中关闭默认的地面瞄准圈，纯靠大号立体夹爪、上沿滑块盘、侧轨刻度与裸眼 3D 视差挑战真实对准。
- **72 台相连的立体主题机台（436 款 3D 玩具）**
  - **经典 12 关**：雪地玩偶屋、玩具车小镇、汪汪队总部、布鲁伊的后院、奇妙花房、珊瑚海湾、星空基地、小马宝莉、小猪佩奇、啦咘啦哆警长、萌鸡小队、蜘蛛侠。
  - **扩展主题 40 关**：环保垃圾分类站、恐龙山谷、工程建设工地、蒸汽小火车站、阳光牧场、甜蜜烘焙屋、缤纷果园、美味料理屋、熊猫竹林、昆虫秘密花园、非洲大草原、极地冰川、童话城堡、海盗藏宝湾、未来机甲工厂、音乐舞台、活力运动场、星空露营地、欢乐马戏团、梦幻游乐园、蓝天国际机场、暖心小医院、烈火消防营、繁忙集装箱港、快乐小学堂、新春庙会街、金字塔探险、樱花和风街、西部牛仔镇、梦幻海底隧道、小小画室、冰淇淋小屋、萌宠咖啡馆、多肉植物园、童话绘本馆、云端彩虹国、南瓜糖果夜、圣诞雪橇村、水晶宝石矿、机甲赛车场。
  - **迪士尼主题 10 关**：米奇妙妙屋、冰雪奇缘宫、疯狂动物城、百亩森林屋、星际宝贝海滩、狮子王荣耀石、阿拉丁神灯市、小美人鱼海湾、超能陆战队舱、乐佩天灯河。
  - **皮克斯主题 10 关**：玩具总动员屋、赛车总动员镇、海底总动员礁、怪兽电力公司、瓦力星际方舟、飞屋环游气球、头脑特工队站、寻梦环游广场、美食总动员馆、青春变形记屋。
  - 顶部机台大招牌实时展示当前关卡名、本轮抓取进度（`★ 0 / 6`）以及通关成就状态；点击左右露出邻机即可平滑横向换台。
- **收藏、任务图卡与通关纪念牌**
  - 抓中玩具后自动送往左前方落奖口，支持「✦ 一键收入墙里」将所有待领玩具一次性摆上 72 层木质展示书架，也可逐个 3D 旋转试玩。
  - 每关内置任务图卡与语音朗读；每抓满 6 件通关即可获得一枚带编号（`No. 001` – `No. 072`）的 3D 镭射纪念牌（支持裸眼 3D 光影倾斜、翻面与本关玩具收藏图鉴查看）。
- **家长设置与分级启蒙学习模式（4.5 岁 → 6 岁+）**
  - 首页底部「家长设置」支持 4 位 PIN 码保护（含恢复码与本机 Touch ID / Face ID 锁屏验证），可独立调节投币限次额度与抓中概率（0%–100%，步进 5%）。
  - 内置可插拔学习引擎（`web/edu/`，学习进度独立存放在 `toy-park-edu-v1`），提供 4 档可切换模式：**关闭（纯玩）**、**英语启蒙 L1**（听词定向抓娃 + 3 秒磨耳朵跟读图卡）、**数学专注 L1**（5 以内实物点数/加法抓娃）、**双语进阶 L2**（双属性英文指令 + Phonics 首音素提示 + 10 以内实物加减）。
  - 配套 **3D 防挫败金色光圈**（同目标连失 2 次触发第 3 次 100% 保底）、**数学「魔法赚币机」**（限币归零时实物看图答题赢 3 枚币）、**「超级爪力充能」**（快问快答激活金色超级爪，本次抓中率锁定 100%），以及家长端「今日待巩固」与 JSON 进度导出/导入。

---

## 平台与操控

| 平台 | 运行方式 | 操控方式 |
|---|---|---|
| **macOS**（13.0+） | 运行 `PocketClaw.app`（见 Releases 中的 `.dmg` / `.zip`） | 方向键 / `WASD` + `Space`，**蓝牙/USB 游戏手柄**，前置摄像头裸眼 3D 探头，鼠标拖动换视角 |
| **iOS / iPadOS**（16.0+） | Xcode 真机编译安装或安装 `.ipa`（支持 iPhone & iPad 横屏） | 触屏摇杆 + 「抓！」，**蓝牙游戏手柄**（Xbox / PS / Switch Pro / 8BitDo / MFi），60Hz 裸眼 3D 探头 |
| **离线 Web** | 运行 `npm run bundle` 后直接双击生成的单文件 HTML | 键盘、鼠标、**浏览器标准游戏手柄**，零联网离线运行 |

### 游戏手柄按键说明（Xbox / DualSense / Switch Pro / 8BitDo / MFi）

- **左摇杆 / 十字键**：移动夹爪（选关页与通关弹窗中用于切换选项）
- **`A / ✕` 或 `RT / R2`**：下爪「抓！」（选关页确认进入）
- **`X / □`**：投币（开启投币限次时）或补充玩具
- **`Y / △`**：一键开关地面瞄准圈
- **`LB / L1`、`RB / R1`**：切换上一台 / 下一台机台
- **右摇杆**（关闭探头时）：平滑转动 3D 观察视角；**按下右摇杆 `R3`**：视角回正
- **`Select / View`**：打开取物口 / 玩具架；**`B / ○` 或 `Start`**：返回选关 / 关闭弹窗
- 支持夹爪合拢、抓中与滑落时的轻微触觉震动反馈（需浏览器/手柄支持）

---

## 目录结构

```text
.
├── web/                  # Three.js 0.180.0 核心 3D 引擎、52 主题场景、316 款玩具模型、音效与 UI
├── macOS/                # 原生 macOS App（AppKit + WKWebView + 60Hz 摄像头裸眼 3D）
│   ├── App/
│   └── PocketClawMac.xcodeproj
├── iPad/                 # 通用 iOS / iPadOS App（UIKit + WKWebView + 60Hz 眼部追踪）
│   ├── App/
│   ├── Tests/
│   ├── bundle-game.sh    # 将 web/ 与 Apple Lossless 音轨打包为离线 Park.html
│   └── PocketClaw.xcodeproj
├── scripts/
│   ├── build-macos.sh    # 一键构建 macOS Release .app / .dmg / .zip
│   └── build-ios.sh      # 一键构建通用 iOS/iPadOS Release .ipa（支持直装真机）
├── qa/                   # 头部追踪、概率、落点、几何、操控与全流程回归测试
├── art/                  # 离线渲染图卡、音轨与模型预处理脚本
├── android/              # 历史 Android WebView 壳工程
└── bundle.mjs            # esbuild 离线单文件/拆分资源打包脚本
```

---

## 从源码构建

### 环境要求

- **Node.js** 18+（建议 22/24）
- **Xcode** 15+（用于构建 macOS 与 iOS / iPadOS 版本）

安装前端构建依赖：

```bash
npm ci
```

### 1. 构建 macOS 版本（`.app` / `.dmg` / `.zip`）

```bash
npm run build:mac
# 产物输出到 dist/PocketClaw-macOS-v3.4.0.dmg 与 dist/PocketClaw-macOS-v3.4.0.zip
```

或直接用 Xcode 打开 `macOS/PocketClawMac.xcodeproj`，选择 `PocketClawMac` Scheme 点击 Run。

### 2. 构建 iOS / iPadOS 通用版本（`.ipa` 或真机安装）

```bash
# 仅构建通用 .ipa（如需指定自己的 Apple 开发者团队，可传入 DEVELOPMENT_TEAM=你的TeamID）
npm run build:ios

# 构建并覆盖安装到已连接的 iPhone / iPad（UDID 可通过 xcrun devicectl list devices 查看）
sh scripts/build-ios.sh <DEVICE_UDID>
```

或直接用 Xcode 打开 `iPad/PocketClaw.xcodeproj`，在 **Signing & Capabilities** 中选择你的 Apple 个人/团队签名并运行到真机。

### 3. 构建浏览器离线单文件 HTML

```bash
node bundle.mjs dist/toy-claw-park.html
```

### 4. 按需生成离线高清英语配音包（可选）

普通单文件 HTML 默认使用系统内置 `speechSynthesis` 离线播报，保持单文件体积精简。如需为 macOS / iPad / Android 原生包内置神经网络高清童声配音，可按需运行增量脚本（读取全部 316 款玩具词条并生成 `web/assets/edu-voices/` 与 `web/edu/voice-manifest.json`）：

```bash
# 免费 Edge 神经网络语音（需先 pip3 install edge-tts）
node art/generate-edu-voices.mjs --provider=edge --voice=en-US-AnaNeural --format=m4a

# 或使用 OpenAI TTS
OPENAI_API_KEY=sk-... node art/generate-edu-voices.mjs --provider=openai --voice=nova --format=both

# 打包原生 iPad/macOS 时显式内联已生成的离线语音包
TOY_CLAW_INCLUDE_EDU_VOICES=1 sh scripts/build-ios.sh
```

---

## 回归测试

```bash
node qa/tracking.mjs     # 裸眼 3D 头部追踪与防抖测试
node qa/chances.mjs      # 抓中概率与抽取边界测试
node qa/landings.mjs     # 滑落弹跳与补货空位布局测试
node qa/toy-motion.mjs   # 玩具材质运动与存档边界测试
```

完整浏览器端到端测试（`qa/mechanics.cjs`、`qa/view-steering.cjs`、`qa/geometry.cjs`）基于 Playwright 运行，可通过 `TOY_CLAW_HTML` 指定待测离线包路径。

---

## 署名与许可说明

- 本项目仅供家庭与个人非商业学习、展示与游玩。
- 内置第三方开源库（Three.js 等）及外部 3D 模型署名（Skye / Bluey / Bingo）均完整保留在应用内「模型署名」页面中。
