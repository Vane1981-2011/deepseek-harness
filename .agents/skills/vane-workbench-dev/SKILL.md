---
name: vane-workbench-dev
description: Vane工作台（vane-workbench/）前端应用开发的强制规则。当用户提到Vane工作台、 vane-workbench、index.html修改、server.mjs、知识卡片、课程映射、bypy下载、 流式播放、音频播放、资源浏览、工作台前端时自动触发。涵盖架构、事件处理、测试、 错误处理、服务端、交付、服务治理、流式UX、音频播放列表、目录浏览、资源总览、 作用域安全十四大铁律。本规则优先级高于AGENTS.md中的通用前端规则（§0.9.2）， 因为它是基于本项目6轮+迭代的实战教训提炼。
---


# Vane工作台开发铁律 v2.0

> **来源**：2026-08-07 全天迭代复盘 + 2026-08-09 适配任务复盘（服务进程稳定性·播放错误处理·流进度提示·深层目录展开·音频连续播放·资源总览·IIFE作用域修复·source_courses审计）
> **定位**：本规则是 Vane工作台 项目的专属开发契约，覆盖该项目所有文件修改。与其他规则冲突时，本规则优先。
> **v2.0 新增**：§8-§15（服务治理·结构化错误·流式UX·目录浏览·音频播放·资源总览·作用域安全·课程审计）

---

## 1. 架构铁律

| # | 规则 | 说明 |
|:--:|:-----|:-----|
| **A1** | **单文件但可读** | `index.html` 允许单文件架构，但HTML/CSS/JS **不得全部压缩为一行**。浏览器对单行超长HTML的DOM解析不稳定，导致事件监听器注册失败。至少保证HTML结构有换行。 |
| **A2** | **IIFE包裹** | 所有JS代码必须包裹在 `(function(){ try{ ... }catch(e){ document.body.innerHTML = 红屏错误 } })();` 中，顶层初始化错误必须可见。 |
| **A3** | **禁止Python内嵌HTML** | 不得将HTML写入Python字符串。使用独立的 `.html` 文件。 |

---

## 2. 事件处理铁律（最高优先级）

| # | 规则 | 原因 | 反模式 |
|:--:|:-----|:-----|:-----|
| **E1** | **禁止onclick调用IIFE内函数** | IIFE闭包内函数在全局作用域不可访问，`onclick="browsePath(...)"` 必定失败 | `<div onclick="browsePath(...)">` |
| **E2** | **必须用data-* + 事件委托** | `data-action` + `data-path` + `document.addEventListener("click",...)` + `e.target.closest(".modal-item")` — 无论元素何时创建，事件始终可达 | 逐个元素 `addEventListener` |
| **E3** | **禁止innerHTML后setTimeout绑事件** | `innerHTML` 替换后原元素的事件监听器丢失，setTimeout不可靠 | `el.innerHTML=h; setTimeout(()=>bind(),10)` |
| **E4** | **事件委托挂在稳定容器上** | `#content` 和 `document` 是唯二可靠的委托容器。不要挂在动态创建的元素上 | `document.getElementById("fileModal").addEventListener(...)` 当modal还不存在时 |

**正确模式**：
```javascript
// ✅ 正确：data属性 + document级事件委托
h += '<div data-action="browse" data-path="...">点击</div>';

document.addEventListener("click", function(e) {
  var el = e.target.closest(".modal-item");
  if (!el) return;
  if (el.dataset.action === "browse") browsePath(el.dataset.path);
});
```

---

## 3. 测试铁律

| # | 规则 | 触发条件 | 阻断动作 |
|:--:|:-----|:-----|:-----|
| **T1** | **全量路由测试** | 任何对KB/weightedMatch/触发词的修改 | 必须跑通12条关键路径：`KPI绩效→toolkit, 金线原理→consulting, 金税四期→tax, 降本增效→management, 股权设计→capital, 红楼梦→culture, 吴晓波→business_vision, 樊登沟通→management_practice, 彭凯平→psychology, 品牌引爆→business_vision, 商业模式→consulting, 道德经→management_practice` |
| **T2** | **全量卡片渲染测试** | 任何对showTopic/renderModule的修改 | 必须验证47个主题的 `showTopic(id,tid)` 输出包含正确标题和全部key_points |
| **T3** | **先测后修** | 任何Bug报告 | 禁止逐次修补。先跑全量自动化测试→列出所有失败项→一次性修复→重新验证全部通过 |
| **T4** | **浏览器真机验证** | 声称"已完成"前 | 必须在真实浏览器（非IAB）中打开测试：导航点击·卡片点击·Q&A输入·弹窗交互 |

---

## 4. 错误处理铁律

| # | 规则 |
|:--:|:-----|
| **H1** | 所有事件处理函数必须 `try-catch` 包裹，`console.error` 输出 |
| **H2** | `ask()` 函数必须有 try-catch + 错误兜底UI（`document.getElementById("content").innerHTML = 错误信息`） |
| **H3** | `showTopic()` 必须有 try-catch，防止单个主题数据异常导致全部卡片不可用 |
| **H4** | 顶层IIFE的catch必须设置 `document.body.innerHTML` 为红色错误提示，确保初始化崩溃时用户可见 |

---

## 5. bypy/服务端铁律

| # | 规则 | 原因 | 示例 |
|:--:|:-----|:-----|:-----|
| **B1** | **bypy输出必须用正则解析** | 日期 `2026-08-06, 13:26:25` 含空格，`split(/\s+/)` 会把日期拆成两段 | 正解：`/^([FD])\s+(.+?)\s+(\d+)\s+(\d{4}-\d{2}-\d{2},\s+\d{2}:\d{2}:\d{2})/` |
| **B2** | **下载必须显示本地路径** | 用户不知道文件下载到哪了 | 弹窗底部黄色提示框：`📥 下载后文件保存在: ~/Downloads/VaneCourses/` |
| **B3** | **server.mjs 修改后必须重启** | Node进程不自动重载 | `lsof -ti:8766 \| xargs kill -9` + 重新spawn |

---

## 6. 交付铁律

声称"已完成"或"已修复"前，必须逐项确认：

```
☐ JS语法: new Function(scriptContent) 通过
☐ 路由: 12条关键路径全部正确
☐ 卡片: 47主题showTopic输出标题+要点完整
☐ 事件: 所有点击路径（导航·卡片·课程·弹窗·下载）可触发
☐ 服务: server.mjs在8766端口正常运行
☐ 浏览器: 真实浏览器打开测试通过（非IAB）
☐ 缓存: 提示用户 Cmd+Shift+R 硬刷新
任一 ☐ 不通过 → 阻断交付
```

---

## 7. 已知陷阱速查

| 陷阱 | 表现 | 原因 | 修法 |
|:-----|:-----|:-----|:-----|
| 单行HTML | 所有交互无反应 | 浏览器DOM解析不完整 | 保持HTML有基本换行 |
| IIFE+onclick | 点击无效，Console可能有`not defined` | `onclick`在全局域找函数 | 改用data-*+事件委托 |
| bypy日期空格 | "该目录下暂无文件" | split拆错字段 | 正则精确匹配 |
| Service Worker缓存 | 修改不生效 | SW缓存旧版JS | Cmd+Shift+R清除 |
| 模板变量`'+kw+'` | 输出显示字面`'+kw[0]+'` | `+`在字符串内而非拼接符 | `"文本"+kw[0]+"文本"` |
| 空数组truthy | source_courses=[]使if(sc)为true | `[]`是truthy | `if(sc && sc.length)` |
| 关键词过短 | "品牌"覆盖"品牌引爆" | 短词评分压制长词 | 加权=100+kw.length*3 |

---

## 8. 服务治理铁律 🆕 v2.0

> **来源**：2026-08-09 服务进程反复死亡·nohup持久化修复

| # | 规则 | 触发条件 | 阻断动作 |
|:--:|:-----|:-----|:-----|
| **S1** | **必须nohup持久化启动** | 任何启动 `node server.mjs` 的命令 | 🚫 禁止裸 `node server.mjs &`。必须用 `nohup node server.mjs > /tmp/vane-server.log 2>&1 &` |
| **S2** | **启动后必须验证存活** | 每次启动服务器 | 3秒后执行 `curl -s -o /dev/null -w "%{http_code}" http://localhost:8766/` → 非200则诊断为启动失败 |
| **S3** | **交付前检查进程** | 声称"服务已启动" | `lsof -i:8766 | grep LISTEN` → 无输出则服务未运行，阻断交付 |

**标准启动命令**：
```bash
lsof -ti:8766 | xargs kill -9 2>/dev/null
sleep 1
cd ~/dshProject/vane-workbench && nohup node server.mjs > /tmp/vane-server.log 2>&1 &
sleep 3
curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:8766/
```

---

## 9. 结构化错误处理铁律 🆕 v2.0

> **来源**：2026-08-09 播放错误处理P0任务·bypy下载超时·文件未找到·权限拒绝

| # | 规则 | 说明 |
|:--:|:-----|:-----|
| **H5** | **服务端返回JSON错误** | `streamFile` 的所有错误路径必须返回 `Content-Type: application/json` + `{"error":"中文描述","code":"ERROR_CODE","path":"..."}` |
| **H6** | **四种标准错误码** | `DOWNLOAD_TIMEOUT`（超时）· `FILE_NOT_FOUND`（文件未找到）· `DOWNLOAD_FAILED`（下载失败）· `PERMISSION_DENIED`（权限不足） |
| **H7** | **前端错误卡片** | 播放失败时显示：⚠️图标 + 中文错误描述 + 🔄重试按钮 + 关闭按钮。错误描述从 `errMap` 查表获取 |

**服务端错误模板**：
```javascript
// server.mjs streamFile catch 块
const errMsg = (e.stderr ? e.stderr.toString() : e.message) || '';
const code = errMsg.includes('timed out') ? 'DOWNLOAD_TIMEOUT' :
             errMsg.includes('not found') ? 'FILE_NOT_FOUND' :
             errMsg.includes('permission') ? 'PERMISSION_DENIED' : 'DOWNLOAD_FAILED';
res.writeHead(500, {'Content-Type': 'application/json'});
res.end(JSON.stringify({error: errMsg, code, path: diskPath}));
```

**前端错误卡片模板**：
```javascript
var errMap = {
  'DOWNLOAD_TIMEOUT': '⏱ 下载超时，文件较大或网络较慢，可刷新页面重试',
  'FILE_NOT_FOUND': '❌ 文件未找到，请检查网盘路径是否正确',
  'DOWNLOAD_FAILED': '⚠️ 下载失败，请检查网络连接或网盘状态',
  'PERMISSION_DENIED': '🔒 权限不足，无法访问该文件'
};
```

---

## 10. 流式播放UX铁律 🆕 v2.0

> **来源**：2026-08-09 P1-1流进度提示·bypy下载同步阻塞·大文件等待体验

| # | 规则 | 说明 |
|:--:|:-----|:-----|
| **U1** | **缓冲指示器** | 音频/视频点击后立即显示：图标 + 文件名 + CSS旋转spinner动画 + "已等待 X分X秒..."实时计时器 |
| **U2** | **超时600秒** | `server.mjs` 的 `bypy download` 超时从300s延长至600s，适配大文件下载 |
| **U3** | **状态轮询** | 前端每3秒轮询 `GET /api/stream/status?path=...` 检测 `streaming`/`error` 状态变化 |
| **U4** | **状态追踪** | `server.mjs` 使用 `dlStatus` Map 追踪每个下载的生命周期：`downloading` → `streaming` → `done`/`error` |

**状态端点实现**：
```javascript
// server.mjs
const dlStatus = new Map();

// 在streamFile中追踪
dlStatus.set(diskPath, { status: 'downloading', startTime: Date.now() });
// ...下载完成后...
dlStatus.set(diskPath, { status: 'streaming', startTime: ..., size: stat.size });

// 状态查询端点
if (url.pathname === '/api/stream/status') {
  const s = dlStatus.get(url.searchParams.get('path'));
  return json(res, s || { status: 'unknown' });
}
```

---

## 11. 目录浏览增强铁律 🆕 v2.0

> **来源**：2026-08-09 P1-2深层目录展开·面包屑·文件筛选

| # | 规则 | 说明 |
|:--:|:-----|:-----|
| **D1** | **面包屑导航** | 目录路径显示为可点击的面包屑：`根目录 › 子目录 › 当前目录`，每段可点击回退 |
| **D2** | **文件类型筛选** | 提供3个筛选按钮：全部(N)、🎧音频(N)、🎬视频(N)，按钮上显示文件计数 |
| **D3** | **递归展开** | 「📂 展开全部子目录」按钮递归获取所有子孙目录文件，聚合为扁平列表 |
| **D4** | **筛选计数** | 筛选按钮的计数必须与实际过滤结果一致，非零筛选结果为空时显示"该筛选条件下无匹配文件" |

**函数架构**：
```
browsePath(dirPath)          → 获取目录 → 缓存 window._currentFiles
    └── renderFileList(path, files, filter)  → 支持筛选渲染
            ├── buildBreadcrumb(path)        → 可点击面包屑
            └── browsePathRecursive(path)    → 递归展开
```

---

## 12. 音频播放列表铁律 🆕 v2.0

> **来源**：2026-08-09 P2-1音频连续播放·播放列表·自动切歌

| # | 规则 | 说明 |
|:--:|:-----|:-----|
| **P1** | **播放列表自动构建** | 点击任意音频文件时，自动从 `window._currentFiles` 提取同目录所有音频文件构建播放列表 |
| **P2** | **上/下一首控制** | 播放器顶部显示 `⏮ 上一首` / `下一首 ⏭` 按钮，首尾边界自动置灰禁用 |
| **P3** | **自动切歌** | `<audio>` 的 `onended` 事件自动切换到下一首。`onerror` 时若非用户主动中止（`MEDIA_ERR_ABORTED`），则跳过当前曲目自动切到下一首 |
| **P4** | **localStorage持久化** | 播放列表和当前索引存入 `localStorage`（key: `vane_playlist`, `vane_playIdx`），刷新页面后恢复 |
| **P5** | **播放列表面板** | 音频数>1时，播放器右侧显示播放列表面板，当前曲目高亮（绿色背景+▶️标记），点击任意曲目切换 |

**核心状态变量**：
```javascript
window._playlist = [...];  // [{name, path, ext}, ...]
window._playIdx = 0;       // 当前播放索引
```

---

## 13. 资源总览模块铁律 🆕 v2.0

> **来源**：2026-08-09 P2-2全部资源总览·第10个侧栏模块

| # | 规则 | 说明 |
|:--:|:-----|:-----|
| **R1** | **第10个模块注册** | 侧栏「工具」分组下新增 `data-page="resources"` 项，`MODS` 对象注册 `resources` 条目，`navigate()` 函数对 `page==='resources'` 分支调用 `browseAllResources()` |
| **R2** | **根目录浏览** | `browseAllResources()` 请求 `/api/list?path=/apps/bypy` 获取网盘根目录，以卡片网格展示顶级目录 |
| **R3** | **Click-to-Browse（data-action委托）** | 点击任意目录卡片通过 `data-action="openResource"` + 内容区事件委托路由到 `openResource(path, name)` → 打开模态框 + `browsePath()` |

**模块注册模板**：
```javascript
// sidebar HTML
<div class="nav-item" data-page="resources">📂 全部资源</div>

// MODS entry
var MODS = { ..., resources:{icon:"📂",name:"全部资源",desc:"百度网盘根目录浏览·所有课程资源"} };

// navigate branch
function navigate(page) {
  ...
  if (page === 'resources') { browseAllResources(); }
  else { renderModule(page); }
}

// 资源卡片使用 data-action（遵循E2+SC4）
h += '<div class="card topic-card" data-action="openResource" data-path="'+path+'" data-name="'+name+'">...';

// 内容区事件委托处理
document.getElementById("content").addEventListener("click", function(e) {
  var card = e.target.closest(".topic-card");
  if (card && card.dataset.action === 'openResource') {
    openResource(card.dataset.path, card.dataset.name);
  }
});
```

---

## 14. 作用域安全铁律 🆕 v2.0

> **来源**：2026-08-09 IIFE作用域审计·onclick可调用性验证·window导出修复

| # | 规则 | 触发条件 | 阻断动作 |
|:--:|:-----|:-----|:-----|
| **SC1** | **onclick函数必须window导出** | 任何在JS生成的HTML中使用 `onclick="fn()"` 时 | 必须在IIFE末尾添加 `window.fn = fn;`。禁止假设函数声明会被hoist到全局 |
| **SC2** | **交付前onclick审计** | 声称"已完成"前 | 扫描所有 `onclick="..."` 属性，验证每个被调函数在全局作用域可访问（`window.`前缀或原生全局函数） |
| **SC3** | **优先使用data-* + 事件委托** | 任何时候 | `data-action` + `document.addEventListener` 优于 `onclick`。仅当需要内联参数且委托不可行时才用 onclick + window导出 |
| **SC4** | **禁止innerHTML中onclick含复杂表达式** | 代码审查时 | `onclick` 值不得超过80字符。复杂逻辑提取为独立辅助函数（如 `switchTrack(delta)`、`jumpTrack(idx)`），`onclick` 仅做简单参数传递调用 |

**window导出模板**（置于 `navigate("consulting")` 之前）：
```javascript
// 🆕 全局暴露 IIFE 内函数（供 onclick 属性调用）
window.clearChat = clearChat;
window.browsePath = browsePath;
window.renderFileList = renderFileList;
window.browsePathRecursive = browsePathRecursive;
window.renderAudioPlayer = renderAudioPlayer;
window.browseAllResources = browseAllResources;
window.openResourceBrowser = openResourceBrowser;
window.openResource = openResource;
window.switchTrack = switchTrack;
window.jumpTrack = jumpTrack;
```

**onclick辅助函数模式**（解决SC4长度限制）：
```javascript
// ✅ 正确：短onclick + 独立辅助函数
function switchTrack(delta){
  window._playIdx = Math.max(0, Math.min(
    (window._playlist||[]).length-1, (window._playIdx||0)+delta
  ));
  try{ localStorage.setItem('vane_playIdx', window._playIdx); }catch(e){}
  renderAudioPlayer(document.getElementById('modalBody'));
}
// onclick="switchTrack(-1)"   ← 仅15字符
// onclick="switchTrack(1)"    ← 仅14字符
```

---

## 15. 课程数据审计铁律 🆕 v2.0

> **来源**：2026-08-09 source_courses跨模块重复审计·business_vision清理验证

| # | 规则 | 触发条件 | 阻断动作 |
|:--:|:-----|:-----|:-----|
| **CA1** | **跨模块重复检测** | 任何对 `source_courses` 数组的修改 | 运行自动化脚本扫描所有9个模块，检测同一课程名出现在≥2个模块的情况 |
| **CA2** | **合理共享判定** | 发现跨模块重复时 | 判定标准：课程内容是否确实跨领域？是→标注「跨域共享·合理」·否→移除冗余副本 |

**审计脚本模板**：
```python
# 扫描所有模块source_courses的跨模块重复
from collections import Counter
dupes = Counter()
for mod, courses in all_modules.items():
    for c in courses:
        dupes[c] += 1
for course, count in dupes.items():
    if count > 1:
        print(f"🔄 {course} → 出现在 {count} 个模块")
```

---

## 16. 交付铁律 v2.0（完整版）

声称"已完成"或"已修复"前，必须逐项确认：

```
☐ JS语法:     new Function(scriptContent) 通过
☐ 括号平衡:   花括号/圆括号/方括号数量匹配
☐ 路由:      12条关键路径全部正确
☐ 卡片:      47主题showTopic输出标题+要点完整
☐ 事件:      所有点击路径（导航·卡片·课程·弹窗·下载·播放列表·筛选按钮）可触发
☐ 服务:      server.mjs在8766端口正常运行（lsof验证）
☐ 启动方式:   nohup持久化（S1规则）
☐ onclick审计: 所有onclick调用的函数已window导出（SC2规则）
☐ source_courses: 无冗余跨模块重复（CA1规则）
☐ 错误处理:   服务端JSON错误码 + 前端中文错误卡片（H5-H7规则）
☐ 浏览器:    真实浏览器打开测试通过（非IAB）
☐ 缓存:      提示用户 Cmd+Shift+R 硬刷新
任一 ☐ 不通过 → 阻断交付
```

---

## 版本历史

| 版本 | 日期 | 变更 |
|:----:|:----:|:-----|
| **v2.0** | 2026-08-09 | 新增§8-§15：服务治理(S1-S3)·结构化错误处理(H5-H7)·流式UX(U1-U4)·目录浏览(D1-D4)·音频播放列表(P1-P5)·资源总览(R1-R3)·作用域安全(SC1-SC4)·课程审计(CA1-CA2)。交付清单从7项扩展至12项。已知陷阱从7项扩展至11项。 |
| v1.0 | 2026-08-07 | 初始版本：架构(A1-A3)·事件处理(E1-E4)·测试(T1-T4)·错误处理(H1-H4)·服务端(B1-B3)·交付(7项)·已知陷阱(7项) |
