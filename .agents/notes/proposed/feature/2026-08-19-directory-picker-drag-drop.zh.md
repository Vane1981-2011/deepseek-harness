# Agent Note: 应用内目录浏览器中的拖拽选择

Status: proposed

[English](2026-08-19-directory-picker-drag-drop.md) | 中文

## 问题

`-browse` 目录对话框（[directory-picker 能力接缝](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md)）只能靠逐级下钻或手动输入路径到达某个文件夹。已经在系统文件管理器里打开该文件夹的用户，会期望把它拖进对话框就能选中，但浏览器出于安全从不通过 `File` API 暴露被拖项的绝对路径——`File.path` 已被禁用。路径其实以被拖项的 `file://` URI 形式存在于 `dataTransfer`（`text/uri-list` 类型）上，在 macOS（访达拖进 Blink/WebKit）上可靠，其他平台尽力而为。被拖入的是文件时，应选中其父目录，而这一解析必须留在宿主侧：在客户端把 `file://` 解码成路径在平台层面很脆弱（Windows 盘符与 UNC 形式），且客户端不得操纵路径段。

## 提案

为 browse 对话框新增「拖拽选择」，由一条宿主解析原语支撑。

- **宿主原语：** 给 `browse` 能力扩展 `resolveDirectory(location, signal?)`，返回 `{ directory: string }`。`location` 是 `file://` URI 或完全限定路径；后端用 Node 的 `fileURLToPath` 解码 URI（跨平台），对非完全限定路径以 `directory-unreadable` 拒绝，`stat` 之后——是目录则返回其自身、是文件则返回其 `dirname`。所有路径/URI 处理都留在宿主侧。
- **线协议：** 新增 `host.resolveDirectory` RPC，仅当 `browse` 能力被服务时可用（与 `host.listDirectory` 相同的守卫）。
- **客户端服务：** `IWorkspaces.resolveDirectory()`，镜像 `listDirectory`。
- **客户端界面：** 对话框成为拖放目标。`dragover` 调 `preventDefault` 且 `dropEffect` 为 `copy`；`drop` 读 `text/uri-list`（依次回退 `text/plain`、`text/x-moz-url`），取首行非注释行的 `file://` URI，交给 `resolveDirectory`，再用返回的目录走现有 `navigate(path)` 着陆。解析失败走对话框现有 alert；非 `file://` 的拖入（如浏览器内部拖拽）被忽略。

## 曾考虑的替代方案

- **客户端自己解码 URI 并切出 dirname。** 否决：Windows `file:///C:/…` 与 UNC 的解码平台脆弱，且客户端不得操纵路径段；Node 的 `fileURLToPath` 在宿主侧正确拥有这一切。
- **复用 `list` 处理被拖路径。** 否决：`list(file)` 会以 `directory-unreadable` 失败，无法解析出文件父目录。
- **File System Access 句柄（`webkitGetAsEntry` / `showDirectoryPicker`）。** 否决：句柄只暴露名称与内容，永不暴露宿主注册工作区所需的绝对路径。

## 验收标准

- `browse` 能力暴露 `resolveDirectory()`，返回目录本身（目录）或其父目录（文件），在临时目录夹具下可确定性测试。
- `host.resolveDirectory` 仅在 browse 能力下可服务，且通过 schema 校验。
- `IWorkspaces.resolveDirectory()` 镜像实现；对话框接受 `file://` 拖放并导航到返回的目录；非 `file://` 拖放被忽略；解析失败走现有 alert。
- 宿主测试覆盖 URI（文件/目录）与路径（文件/目录）两种解析以及非完全限定路径的拒绝；组件测试覆盖「拖放→导航」与「非 `file://` 拖放被忽略」；`pnpm run test:gui` 全绿；`DSH_SNAPSHOT=replay pnpm run test:web` 全绿。

## 风险

- `text/uri-list` 仅在 macOS 上可靠填充（Windows/Linux 尽力而为）；该限制会被记录，路径编辑器仍是跨平台兜底。
- 被拖的符号链接经 `stat` 解析（跟随链接），与 browse 后端既有的符号链接策略一致。
- 拖放不新增安全隐患：宿主像路径编辑器一样解析并校验路径，且 `workspace.create` 在采纳时做规范化。
