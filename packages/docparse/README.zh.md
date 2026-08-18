# docparse/ — 文档解析能力族

[English](README.md) | 中文

该能力族提供与提供方无关的文档格式检测与分块解析、十一个本地格式适配器，以及消费它们的面向模型的工具。

| 包 | 角色 | ctx 键 |
|---|---|---|
| [`docparse/`](docparse/README.md) | 定义格式注册、检测、块窗口组装、扫描与 `DocumentParseError` 分类体系 | `ctx.docparse` |
| [`docparse-local/`](docparse-local/README.md) | 提供十一个本地格式适配器（markdown/text/csv/json/xml/html/pdf/docx/xlsx/rtf/odt） | 注册到 `ctx.docparse` |
| [`tool-docparse/`](tool-docparse/README.md) | 向模型暴露 `parse_document` 与 `scan_documents` | 注册到 `ctx.tools` |

[docparse 能力 seam Agent Note](../../.agents/notes/implemented/architecture/2026-08-17-docparse-capability-seam.md) 记录了为何块窗口组装与块工具函数放在服务包中。

子系统参考——`ParsedDocument`、`DocumentBlock`、`ParseEvent`、`DocumentFormat`、请求/结果类型与错误分类体系——见 [docs/subsystems/docparse.md](../../docs/subsystems/docparse.md)。

## 挂载

docparse 三件套是可选能力，不属于 agent loop 主干。可运行的 overlay 位于 [examples/docparse-agent](../../examples/docparse-agent/cordis.yml)，把它应用到 headless profile：

```sh
pnpm dsh --profile headless --patch examples/docparse-agent/cordis.yml "<task>"
```

该 patch 覆盖 `dsh-base` + `dsh-headless`，换入一个 mock 模型（`docparse-mock-llm`），并插入 `docparse`、`docparse-local` 与 `tool-docparse` 三行。要在其他组合中启用它，把同样的三行插入该组合的 `cordis.yml`（先 `docparse`，再 `docparse-local`，最后 `tool-docparse`）。
