# Agent Note: 应用内目录浏览器中的常用位置快捷导航

Status: proposed

[English](2026-08-19-directory-picker-common-locations.md) | 中文

## 问题

`-browse` 应用内目录对话框（[directory-picker 能力接缝](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md)）只在宿主主目录打开。要到达「桌面 / 文档 / 下载」，只能从主目录逐级下钻、或手动输入路径；而系统原生选择器在自己的侧边栏里把这些位置一键呈现，因此应用内界面在最常见的「第一步跳转」上反而更差。当前没有任何机制列出这些位置，而且只有宿主才能按平台可靠地知道它们。

## 提案

为 `browse` 能力及其应用内对话框新增「常用位置快捷导航」。

- **宿主原语：** 给 `browse` 能力扩展 `commonLocations(signal?)`，返回 `CommonDirectory[]` —— 一个全新的最小化 `{ kind: 'home' | 'desktop' | 'documents' | 'downloads'; path: string }` 类型（`kind` 键驱动客户端本地化；复用 `DirectoryEntry` 会把无意义的 `hidden` 标志拖上线）。后端基于 `homedir()` 按平台推导「主目录 / 桌面 / 文档 / 下载」，过滤掉不存在的目录，并按该固定顺序返回。平台知识留在后端；客户端依旧永不自己拼路径段。
- **线协议：** 新增 `host.listCommonLocations` RPC，仅当 `browse` 能力被服务时可用（与 `host.listDirectory` 相同的 `directory-picker-unavailable` 守卫），并配套 schema、rpc-map 条目与 handler。
- **客户端服务：** `IWorkspaces.listCommonLocations()`，镜像 `listDirectory`。
- **客户端界面：** 对话框左侧新增一条 ~168px 的常用位置竖栏，列出这些位置（标签按 `kind` 本地化）、高亮路径等于当前层级路径的那一项，点击后走现有「锚定选择」的 `navigate(path)` 着陆逻辑 —— 跳转失败走对话框现有 alert。右侧 Miller 列保持宽度不变。

跨平台：每个位置都是 `homedir()` + 标准名（Windows 为 `%USERPROFILE%\<名称>`，macOS/Linux 为 `~/<名称>`）；缺失的目录被省略。Windows 的已知文件夹重定向（被 OneDrive 移走的桌面/文档）记录为已知限制，而不是引入新依赖。

失败姿态：打开时 `commonLocations` 失败则降级为「无侧边栏」的对话框（列目录与导航不受影响）；点击某个位置后 `list` 失败走现有 alert。不新增错误码。

## 扩展接缝：文件筛选与多选

此处只记录为「延后的扩展点」，不实现：`list(path?)` 未来新增可选 `options` 参数用于名称/类型筛选（向后兼容）；目录流 owner 的 `onPicked(path)` 与对话框的 `onOpen(path)` 是多选接缝 —— 未来新增 `mode` 与 `onPicked(paths[])` 时一并改这两处签名。两者都写进 README 的 Known Limitations，并与本 note 交叉链接，让接缝显式存在、又不写投机代码、不改未使用的契约。

## 曾考虑的替代方案

- **把常用位置塞进每个 `DirectoryListing`。** 否决：它们是宿主全局事实，与被列的层级无关；每个 listing 都重复一遍既冗余又语义错位。
- **加到 `host.describe` 快照里。** 否决：`describe` 是通用宿主快照；独立 RPC 把目录选择器的关切留在选择器接缝上，并与 `listDirectory`/`createDirectory` 一致。
- **用户可配置书签。** 暂缓：需要持久化存储 + 「固定」入口，且当前没有消费方；固定标准集已满足需求。将来书签扩展可另加一条原语，不影响本条。
- **用 chips 横排替代侧边栏。** 否决：常用位置是一级跳转目标，常驻侧边栏比与面包屑争抢的标题行更易发现，也更贴近系统选择器的心智模型。

## 验收标准

- `browse` 能力暴露 `commonLocations()`，返回经存在性过滤的 `{ kind, path }[]`，且在注入的 home/platform 下可确定性测试。
- `host.listCommonLocations` 仅在 browse 能力下可服务，且通过 schema 校验。
- `IWorkspaces.listCommonLocations()` 镜像实现；对话框渲染侧边栏、高亮当前位置、点击走现有着陆逻辑。
- `commonLocations` 失败时隐藏侧边栏而不阻断对话框。
- 现有 [capability-seam note](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md) 更新为在 `browse` 形态中包含 `commonLocations()`。
- 宿主单测覆盖跨平台推导与存在性过滤；组件测试覆盖侧边栏渲染/点击/降级；`pnpm run test:gui` 全绿；`DSH_SNAPSHOT=replay pnpm run test:web` 全绿（可见输出变更）。

## 风险

- Windows 被 OneDrive 重定向的桌面/文档会解析到可能不存在的 `%USERPROFILE%` 名称，因此这些条目被省略 —— 在原生 known-folder 探测值得实现前，这是已记录的已知限制。
- 侧边栏在固定 680px 对话框上会挤窄 Miller 列；现有的短/窄视口 clamp 保持其可用。
- 「常用」固定为标准集合；需要任意固定目录的部署要用延后的书签扩展。
