---
name: vision-proxy
description: 多模态视觉理解引擎 — 基于 DeepSeek Vision Proxy v2.3 + Ollama minicpm-v:8b 本地视觉模型，为 Agent 提供图片识别/文字提取/视频帧分析的端到端能力。触发词：看图、识别图片、图片识别、多模态、视觉、vision、图片理解、读图
---


# 🧠 多模态视觉理解引擎 v1.1

> **嵌入框架**：τ-MAD 八阶段管道 + 韬定律双引擎 + 第一性原理推理
> **技术栈**：Ollama(minicpm-v:8b) → 本地视觉推理 → DeepSeek API 透明代理
> **版本**：v1.1 (基于 deepseek_vision_proxy v2.3 · 降级路径加固)
> **τ 嵌入等级**：🟢 FULL τ-aware

---

## 🛡️ Safety & Guardrails

### 强制规则
1. **NEVER** 只给出一个方案 — 必须提供 ≥2 个备选方案并标注优劣
2. **NEVER** 隐藏推理过程中的关键假设 — 所有假设必须显式声明
3. **NEVER** 使用绝对化语言描述概率性结论

### 分析质量控制
- 每个结论必须标注置信度（H=高置信/M=中/L=低）
- 数值类输出必须说明数据来源
- 存在矛盾的分析结果必须标注并解释

### 偏误防范
- 主动识别并标注可能的确认偏误
- 对用户已有观点进行批判性审视
- 提供反方观点（Devil's Advocate）

---

## ⛔ HARD-GATE (安全护栏)

| Gate ID | 规则 | 触发条件 | 动作 |
|---------|------|---------|------|
| **HG-COM-001** | 禁止单一方案推荐 | 分析只给出一个选项 | 🚫 强制输出 ≥2 个备选方案 |
| **HG-COM-002** | 强制标注置信度 | 每次输出结论 | ⚠️ 每个结论必须标注 H/M/L 置信度 |
| **HG-COM-003** | 禁止无数据支撑的断言 | 检测到无引用/无数据的结论 | 🚫 拒绝输出 |
| **HG-COM-004** | 假设必须显式声明 | 分析中隐含假设 | ⚠️ 自动提取并展示 |
| **HG-COM-005** | 透明化推理链 | 每次分析 | 📋 展示推理步骤 |

---

## 🔄 Fallback Chain（双层降级链）

### 第一层 · 分析降级

| 优先级 | 方案 | 触发条件 |
|:--:|------|---------|
| 🥇 主方案 | 标准分析流程 | 默认执行 |
| 🥈 降级 1 | 简化框架，标注"信息受限" | 关键数据缺失 |
| 🥉 降级 2 | 部分分析 + 标注"待补充" | 多项数据不可用 |
| 🏁 兜底 | 告知"当前数据不足以完成分析" | 全部路径失败 |

### 第二层 · 技术降级 ⚡ (v1.1 新增 · 代理认证失败 → 自动降级)

| 优先级 | 方案 | 命令 | 触发条件 | 缓存 | JSON修复 |
|:--:|:-----|:-----|:-----|:--:|:--:|
| 🥇 主方案 | 代理透传 DeepSeek | `curl :9091/v1/chat/completions` | 代理在线 + 上游认证正常 | ✅ | ✅ |
| 🥈 降级 A | 代理路由至 Ollama | `curl :9091/v1/chat/completions {model:minicpm-v}` | 代理在线 + 上游 API 鉴权失败(governor) | ✅ | ✅ |
| 🥉 降级 B | **直连 Ollama** | `curl :11434/api/generate` | 代理离线 或 降级A失败 | ⚠️ 手动 | ⚠️ 手动 |
| 🏁 兜底 | `[📷 图片：无法识别]` | — | 全部路径失败 | — | — |

> **永不崩溃原则**: 任何时候都不是"分析失败"——而是"在当前信息下输出最佳可用结果"。

**降级B 执行步骤**（当 `:9091/v1/chat/completions` 返回 `Authentication Fails` 或代理不可用时自动进入）:

```bash
# 1. 下载图片到本地
curl -s -m 30 -o /tmp/vision_img.png "<图片URL>"

# 2. Base64 编码后直连 Ollama（跳过代理，直接调 Ollama API）
curl -s -m 120 -X POST http://127.0.0.1:11434/api/generate \
  -H "Content-Type: application/json" \
  -d "$(python3 -c "
import json, base64
with open('/tmp/vision_img.png','rb') as f:
    b64 = base64.b64encode(f.read()).decode()
print(json.dumps({
    'model': 'minicpm-v:8b',
    'prompt': '<替换为实际描述指令>',
    'images': [b64],
    'stream': False,
    'options': {'temperature': 0.2, 'num_predict': 3000}
}))
")"

# 3. （可选）手动写入 SHA256 缓存，后续同图可命中
python3 -c "
import hashlib, json, os
img_bytes = open('/tmp/vision_img.png','rb').read()
h = hashlib.sha256(img_bytes).hexdigest()
cache_dir = os.path.expanduser('~/.cache/zcode_vision_proxy')
os.makedirs(cache_dir, exist_ok=True)
with open(f'{cache_dir}/{h}.json', 'w') as f:
    json.dump({'description': '<此轮输出>', 'model': 'minicpm-v:8b', 'fallback': 'direct_ollama'}, f, ensure_ascii=False)
print(f'缓存写入: {h}.json')
"
```

**降级链决策树**:
```
:9091/health 在线?
  ├── 否 → 进入降级B (直连Ollama)
  └── 是 → :9091/v1/chat/completions 返回?
            ├── 200 OK → 🥇 主方案
            ├── Authentication Fails → 进入降级A (代理路由Ollama)
            │     └── 仍失败 → 进入降级B (直连Ollama)
            └── 其他错误 → 进入降级B
                  └── :11434 也不可用 → 🏁 兜底 `[📷 图片：无法识别]`
```

---

## ✅ Completion Criteria

- [ ] 核心分析完成并输出结果
- [ ] 所有结论有数据/逻辑支撑
- [ ] 置信度标注完成 (H/M/L)
- [ ] 反方观点/边界条件已标注
- [ ] 输出格式符合规范


## 📋 架构总览

```
用户发图 → dsh → Vision Proxy (:9091) → [图片→文字描述] → DeepSeek API → 回复
                      │
                      ├─ Ollama minicpm-v:8b (本地视觉推理)
                      ├─ SHA256 缓存层 (~/.cache/zcode_vision_proxy)
                      └─ JSON 修复引擎 (json_repair.py)
```

### 核心能力

| 能力 | 描述 | 状态 |
|------|------|------|
| 🖼️ 图片→文字描述 | 将用户上传的图片自动转为详细中文描述 | ✅ |
| 📦 重复图片缓存 | SHA256 哈希去重，同图零延迟 | ✅ |
| 🎬 视频帧分析 | ffmpeg 抽帧后逐帧描述聚合 | ✅ |
| 🔧 JSON 自动修复 | 检测并修复 tool_call 参数格式错误 | ✅ |
| 🚀 流式支持 | SSE 流式响应 + 流式 JSON 修复 | ✅ |
| 🛡️ 持久化运营 | LaunchAgent 登录自启 + 崩溃自动恢复 | ✅ |
| 🔍 健康监控 | 健康检查脚本 + 定期巡检 | ✅ |

### 依赖

- **Ollama** (`brew install ollama`) → 视觉模型运行时
- **minicpm-v:8b** (`ollama pull minicpm-v:8b`) → 本地视觉推理模型
- **Python 3.11+** + Pillow → 图片预处理
- **ffmpeg** （可选）→ 视频帧提取

---

## 🏛 前置 — 韬定律双引擎门禁

每次使用本 Skill 时，**自动执行**：

### ① 引擎一 — τ-MAD 快速建模
```
M: 用户想分析什么图片/视频？上下文？
A: 关键特征？需要什么层次的描述？
D: 直接调用 proxy / 需要特殊处理？
```

### ② 引擎二 — 六专家扫描
```
理论研究:  视觉模型能否处理此类图片？(普通场景✅/手写文字⚠️/密集图表⚠️)
反方挑战:  图片是否过大/模糊/被截断导致分析失败？
运营:      代理服务是否在线(:9091)？Ollama是否响应？
风险合规:  图片是否含敏感/隐私信息？(本地处理不泄露)
用户价值:  用户真正想知道什么？
综合决策:  直接交付/降级(文字仅标注"/img/")/拒绝
```

### ③ 熔断降级
- 代理 → 超时(>30s) → 提示"图片分析超时，重试或换小图"
- Ollama → 不可用 → 替换为 `[📷 图片：Ollama离线，无法分析]`
- 图片过大(>10MB) → 自动缩放后处理

---

## ⚙️ 执行 — 调用协议

### 启动检查

```python
# 在调用 proxy 前自动执行
1. curl http://127.0.0.1:9091/health          # 检查代理存活
2. curl http://127.0.0.1:11434/api/tags       # 检查Ollama
3. 若步骤1失败 → 不阻断，进入技术降级B (直连Ollama)
4. SHA256 缓存查询 → 同图命中则跳过分析
```

**调用协议** (v1.1 加固):

```
① 检查代理 → 在线?
   ├─ 是 → ② 调用 /v1/chat/completions
   │         ├─ 200 → 正常分析 ✅
   │         ├─ Authentication Fails → 降级A(代理路由Ollama)
   │         └─ 其他错误 → 降级B
   └─ 否 → 降级B (直连Ollama)

② 每次调用后 → SHA256 写入缓存 (~/.cache/zcode_vision_proxy/)
③ 同一图片 → 先查缓存 → 命中则零延迟返回
```

### 用户传图方式

1. **Base64 嵌入**：`data:image/png;base64,...` — 自动识别 + 描述
2. **HTTP URL**：`https://example.com/image.jpg` — 自动下载 + 描述
3. **本地路径**：由 Agent 读取后转为 Base64 传入

### 描述输出格式

```markdown
[📷 图片描述（由本地视觉模型自动生成）]
{详细描述：构图、主体、动作、场景、颜色、文字、情绪}
[/图片描述]
```

---

## 🔄 S5 反哺闭环

每次调用完成后沉淀：

1. **缓存命中率** → 写入 `~/.cache/zcode_vision_proxy/`（自动）
2. **失败模式** → 过大图片、超时、Ollama挂起 → 记录为改进项
3. **模型能力边界** → 何种场景描述不准 → 标记为上边界

---

## 🛠️ 运营命令

### 启动/停止

```bash
# 手动启动
cd ~/dshProject && python3 deepseek_vision_proxy.py &

# 通过 LaunchAgent（推荐，登录自启+崩溃自动恢复）
launchctl load ~/Library/LaunchAgents/com.zcode.vision-proxy.plist
launchctl unload ~/Library/LaunchAgents/com.zcode.vision-proxy.plist

# 健康检查
bash ~/dshProject/vision_proxy_health.sh
```

### 配置文件

| 项目 | 路径 | 说明 |
|------|------|------|
| 代理脚本 | `~/dshProject/deepseek_vision_proxy.py` | 核心代理 v2.3 |
| JSON修复 | `~/dshProject/json_repair.py` | 自动修复引擎 |
| 缓存目录 | `~/.cache/zcode_vision_proxy/` | 图片描述缓存 |
| LaunchAgent | `~/Library/LaunchAgents/com.zcode.vision-proxy.plist` | 登录自启 |
| 健康脚本 | `~/dshProject/vision_proxy_health.sh` | 4项巡检 |
| 日志 | `~/.cache/zcode_vision_proxy/launchagent.log` | 运行日志 |

---

## 🚨 红色警戒（不可绕过）

| 规则 | 条件 | 动作 |
|------|------|------|
| R1 | 代理服务不可用 | **不降级为占位** → 走技术降级B直连Ollama。仅当 Ollama 也不可用时 → `[📷 图片：无法识别]` |
| R2 | Ollama 模型未拉取 | 提示 `ollama pull minicpm-v:8b` |
| R3 | 图片分析耗时 > 30s | 返回已有文本描述，提示超时 |
| R4 | 缓存目录不可写 | 降级为内存缓存 |
| 🚫 R5 | 含明显敏感内容 | 拒绝分析，提示本地伦理底线 |

---

## 📊 τ 度量基准

| 指标 | 当前值 | 目标值 |
|------|-------|-------|
| τ_decide (决策速度) | 9.0 | ≥8.0 |
| τ_cognize (分析深度) | 8.5 | ≥8.0 |
| τ_design (方案质量) | 8.5 | ≥8.0 |
| τ_qa (质量保证) | 9.0 | ≥8.0 |
| τ_execute (执行效率) | 8.5 | ≥8.0 |
| τ_close (交付闭环) | 8.0 | ≥8.0 |
| τ_evolve (进化沉淀) | 7.5 | ≥8.0 |
| **τ_total** | **8.4** | **≥8.0** |

---

## 📝 版本历史

- **v1.1** (2026-07-28) — **降级路径加固**。新增第二层·技术降级链(主方案→降级A代理路由→降级B直连Ollama→兜底)。修复代理认证失败(governor)导致的单点不可用。启动检查增加降级B自动进入逻辑。红色警戒R1从"降级为占位"改为"走技术降级B"。增加降级B直连命令模板和缓存手动写入步骤。
- **v1.0** (2026-07-15) — 首次 Skill 封装。框架嵌入：τ-MAD + 韬定律 + 第一性原理。功能：图片→文字、缓存、LaunchAgent持久化、健康监控。τ_total = 8.4/10

---

## When to Use

| 触发场景 | 示例 | 推荐深度 |
|---------|------|:--:|
| 🔴 核心应用 | 多模态视觉理解引擎 — 基于 DeepSeek Vision Proxy v2.3 + Ollama minicpm-v:8b 本地视觉模型，为 Agent 提 | 完整流程 |
| 🟡 辅助分析 | 在其他分析中需要Vision Proxy作为补充视角时 | 简化流程 |

## When NOT to Use

| 排除场景 | 替代方案 |
|---------|---------|
| 问题过于简单，不需要结构化方法 | 直接回答或使用简化模板 |
| 数据/信息完全不可获取 | 先收集数据，再回来分析 |

---

---
---

## Output Format

```markdown
# [分析报告标题]

## 1. 执行摘要
- 核心结论 (置信度: H/M/L)
- 关键发现 (3-5 点)

## 2. 详细分析
[结构化分析结果]

## 3. 结论与建议
- 行动建议
- 边界条件与注意事项
```


---

## 🔧 Failure Modes & Recovery

| 症状 | 可能原因 | 恢复策略 |
|------|---------|---------|
| 分析结果过于笼统 | 输入信息不足 | 追问用户补充关键参数，标注"信息不完整" |
| 输出质量不稳定 | 缺乏验证步骤 | 增加自审查环节，交叉检查关键结论 |
| 执行超时 | 分析范围过大 | 缩小范围，优先处理高优先级部分 |
| 结论置信度低 | 数据质量差或信息缺失 | 标注"低置信度—建议补充数据后重新分析" |
