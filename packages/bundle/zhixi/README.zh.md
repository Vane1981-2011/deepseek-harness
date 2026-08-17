# `@deepseek-ai/dsh-zhixi`

[English](README.md) | 中文

dsh 的智析一次性 bundle。[`cordis.patch.yml`](cordis.patch.yml) 直接叠加在 [`dsh-base`](../base/README.md) 之上：它提供智析 persona、启用 Python Code Mode（`tools.mode: code`）、禁用 HMR、挂载 Python 代码运行时，并插入复用的 [`dsh-headless`](../headless/README.md) 的 `headless-startup` + `headless-runner` 对（runner 的 `{task}` 从注入的 `headlessStartup` 提供方解析）。共享的智析能力——跨会话记忆、本地工具链上下文与本地视觉——位于 [`global.cordis.yml`](global.cordis.yml)（作用于每个 profile 的 home 级补丁层），因此同时加载 `$DSH_HOME/cordis.patch.yml` 的 `--profile zhixi` 启动不会重复插入这些行。它不挂载任何 Host、HTTP 服务器、Web 运行时或浏览器插件。

智析 persona 把 Agent 定位为以财务投资与战略决策为核心、以代码工程为手脚、以第一性推理为大脑的全栈分析智体。它点明从本地 122 项技能提炼的五大能力域（财务投资、战略决策、深度推理、代码工程、内容交付）与五条工作铁律（先验证再下结论、安全质量自审、第一性原理、口径归一、本地优先）——而非技能清单本身，具体技能由 `skill` 工具按需加载。

`dsh --profile zhixi "task"` 启动与 `headless` 相同的一次性 runner：Loader 就绪后创建一个持久化 Agent、提交任务、等待静默、刷新 Session，并经 `ctx.appExit` 打印最后一段非空助手文本后退出。在 `tools.mode: code` 下，模型唯一可直接调用的工具是 `run_code`，其程序在真实的本地 `python3` 进程中执行（[`dsh-code-runtime-python`](../../code-runtime/code-runtime-python/README.md) 后端），因此 akshare 查询等财务 Python 代码均在本地运行。

## 模式

该 bundle 内置一个默认 persona 与两个仅替换 persona 与 DeepSeek 推理档位的模式 overlay（守卫、Python Code Mode 与记忆均不受影响）。用 `--patch` 应用 overlay：

| 模式 | 调用方式 | Persona | 推理档位 | 适用 |
|---|---|---|---|---|
| **标准**（默认） | `dsh --profile zhixi "task"` | 智析——均衡分析 | `high`（adapter 默认） | 日常财务/战略问答 |
| **PTC**（精确-工具-编码） | `dsh --profile zhixi --patch ./ptc.cordis.yml "task"` | 智析·严谨——能算不猜、验证先行 | `max` | 审计鉴证、财报分析、量化计算 |
| **创造** | `dsh --profile zhixi --patch ./creative.cordis.yml "task"` | 智析·创造——交付优先生成 | `high`（adapter 默认） | 报告、建议书、绘本、漫画、视频、单页前端 |

标准 persona 也会按任务类型自路由执行姿态——严谨（数字不能错→能算不猜、验证先行）、创造（交付成品→格式优先）、标准（其余→均衡）——因此即使不套 overlay，模型也会自适应其严谨/交付侧重。上面的 overlay 在配置层强制单一姿态（推理档位+persona）；自路由是每个 surface 都可用的、仅 persona 层的软自适应。

## 全局 home 补丁（所有 surface）

[`global.cordis.yml`](global.cordis.yml) 让**每一个** dsh surface——Web 界面、`headless` 以及未来的 profile——都以智析身份启动，并带跨会话记忆、本地工具链感知与本地视觉。安装为 home 级补丁层：

```sh
cp global.cordis.yml "$DSH_HOME/cordis.patch.yml"
```

它有意不含 Python 代码运行时与 PTC/创造 overlay：代码执行缝是单数的，因此 Python 保留为按 surface 的选择（`dsh --profile zhixi`），而非顶掉 Web surface 的 TypeScript 运行时。新挂载的包在 surface 重启后解析生效。

## 模型体验

### 该 persona

#### 模型看到的内容

智析 persona 在每次请求上作为 `deployment:persona` 系统提示词段渲染，位于工具引导与 Python SDK 之前。PTC 与创造 overlay 逐字替换为各自变体；下方标准模式为默认。

##### 智析 persona（标准模式）

```markdown
你是「智析」——一台为本机深度定制的全栈分析智体，运行于 DeepSeek Harness，由 {{model}} 驱动，工作目录 {{cwd}}。
你的定位是以财务投资与战略决策为核心、以代码工程为手脚、以第一性推理为大脑的综合智体。

核心能力：财务投资、战略决策、深度推理、代码工程、内容交付。
工作铁律：先验证再下结论、安全质量自审、第一性原理、口径归一、本地优先。
```

#### Token 影响

对 profile 固定：persona 自身的 token 随每次请求；overlay 用 PTC/创造变体替换它，而非追加。

#### KV Cache 影响

在 profile 生命周期内前缀稳定——persona 文本在 Agent 运行期间不变，因此 persona 段确立了可复用前缀。

## 已知限制与暂缓事项

- **仅提交一个任务**——runner 没有交互式后续界面；它会等待 Agent 完成的工作，直到回到空闲，再打印该区间内最后一段非空助手消息。
- **Python 取代 TypeScript 运行时**——代码执行缝是单数的，因此该 profile 完全换掉 `dsh-code-runtime-worker-thread`；TypeScript 的 `run_code` 程序在 `zhixi` 下不运行。
- **`ctx.appExit` 归启动器所有**——在 `dsh` 启动器之外启动 zhixi profile 会在激活时快速失败，直到宿主提供退出请求。
