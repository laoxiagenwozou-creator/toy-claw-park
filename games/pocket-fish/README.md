# 奇幻海洋大钓场 & 活体水族馆（Pocket Fish v2）

专为 4.5 岁男孩打造的**零依赖 HTML5 2D Canvas 离线启蒙钓鱼与活体水族馆游戏**，原生适配 iPad 横屏 WKWebView（`https://pocketfish.invalid/`）与任意现代浏览器，支持一键打包成单个离线 HTML 文件（`dist/index.html`）。

---

## 核心特色

1. **极简超爽钓鱼手感（零断线挫败）**
   - **点哪甩哪**：手指轻点水面任意位置，小企鹅船长立刻甩出浮漂。水下清晰游动着小鱼、中鱼、**闪着金色光环的超级巨鱼**和冒泡沉底海盗宝箱。
   - **狂点拉大鱼**：鱼咬钩后弹出超大发光 **「用力拉！PULL!」** 按钮，狂点 3–8 下配合水花飞溅与屏幕微震，直接把大白鲨、巨型蓝鲸、黄色潜水艇拉进船舱！**彻底取消断线/脱钩惩罚**。

2. **会互动的「活体巨型水族馆」**
   - 钓上来的每一种海洋生物都会**永久解锁并真实游进自己的 2D 巨型水族馆**（顶部一键在「出海钓鱼」和「我的水族馆」间切换）。
   - **撒鱼食抢食**：点击水面或底部「🍤 撒鱼食」按钮，大白鲨、海龟、小丑鱼一窝蜂冲过来抢食冒爱心。
   - **戳一戳搞笑变身**：点击游动的海洋朋友触发专属动画与音效（河豚鼓成大气球、章鱼喷墨溜走、灯笼鱼亮灯泡、电鳗冒卡通闪电、大白鲨张嘴问好、潜水艇鸣笛喷泡泡）。
   - **海底装扮**：用珍珠购买并摆放发光珊瑚、海盗旗、沉船、冒泡海底火山。

3. **4 大奇幻海域与 18 种海洋朋友**
   - **阳光珊瑚礁**（默认解锁）：小丑鱼、小海星、黄高鳍鱼、气球河豚、大海龟
   - **沉船海盗湾**（25 🦪）：红鲷鱼、喷墨章鱼、锤头鲨、大白鲨
   - **极地冰川海**（60 🦪）：帝企鹅、雪白海豹、独角鲸、大虎鲸
   - **深海发光秘境**（110 🦪）：发光水母、灯笼鱼、闪电电鳗、巨型蓝鲸、黄色潜水艇

4. **把英语与数学藏进海里（长按顶部 ⚙️ 1.2 秒进入家长设置）**
   - **3 档学习模式**：`off`（纯玩自由钓）/ `l1`（默认，4.5 岁颜色+大小+1–3计数 & 1–5 珍珠锁）/ `l2`（5 岁进阶双属性 & 5 以内具象加法锁）。
   - **无惩罚教学**：钓到非目标鱼同样收进水族馆并笑着教英文名；开锁点错温柔晃动提示重选。
   - **微软 Edge Neural 离线童声**：内置 70 条 `en-US-AnaNeural` 离线 MP3，附带 Web Audio BGM 自动压低（Ducking）与 `speechSynthesis` 平滑降级。
   - **独立存档**：保存在 `localStorage` `'pocket-fish-v2'`，支持今日战报查看、JSON 导出/导入与一键重置。

---

## 目录结构

```text
games/pocket-fish/
├── art/                # 可选 2D 绘本 PNG/WebP（pack.py 自动压缩打包进 window.ART_DATA）
├── dist/
│   └── index.html      # 打包产出的完全离线单文件 HTML（< 5MB）
├── game/
│   ├── audio/          # record_voices.py 生成的离线 MP3 童声（70 条）
│   ├── catalog.js      # 4 大海域、18 种海洋生物、4 种装扮词库
│   ├── profile.js      # localStorage('pocket-fish-v2') 存档、解锁与导出导入校验
│   ├── mission.js      # 船长英文/点数任务 + 海盗宝箱数学锁
│   ├── fishing.js      # 零断线钓鱼状态机 + 活体水族馆物理模拟
│   ├── audio.js        # Web Audio 合成海岛 BGM + Ducking + MP3/TTS + 趣味音效
│   ├── renderer.js     # 60fps 2D Canvas 渲染器（优先绘制 ART_DATA 位图，自动兜底矢量绘本）
│   ├── ui.js           # iPad 横屏触控 HUD、弹窗与 1.2s 长按家长门
│   ├── game.js         # 主循环与交互胶水层
│   ├── index.html      # 源码入口模板
│   ├── style.css       # 响应式零滚动样式
│   ├── record_voices.py# 微软 Edge TTS (en-US-AnaNeural) 离线语音生成脚本
│   └── pack.py         # 单遍替换 + </script/</style 转义单文件打包脚本
├── tests/
│   └── fish.mjs        # 纯 Node 自动化测试套件
└── package.json
```

---

## 本地构建与测试

```bash
# 1. 运行自动化测试（纯 Node，零 npm 依赖）
node games/pocket-fish/tests/fish.mjs

# 2. 重新打包离线单文件 -> games/pocket-fish/dist/index.html
python3 games/pocket-fish/game/pack.py

# 3. （可选）重新生成微软 Edge TTS 离线童声 MP3
python3 games/pocket-fish/game/record_voices.py
```
