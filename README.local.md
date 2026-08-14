# 本地运维笔记 · Local Ops Notes

> 本文件记录本机 checkout 的适配改动与已知坑，供后续会话/自己快速对齐。
> 仅描述**已证实的事实**；推测项显式标注 `[likely·未复现]`。

## 1. 本机适配概览

- 环境：macOS arm64 · Node 22.22.2 · pnpm 11.7.0（与仓库 `packageManager` 精确一致）
- 安装：`pnpm install` → `pnpm run typecheck` → `pnpm run build` 均通过
- Python SDK：`uv sync --project python/sdk --group test`（venv 位于 `tmp/py-sdk-venv`，已 gitignore）
- 运行时载体：`pnpm exec tsx scripts/build-exe-for-python-sdk.ts --skip-build`（产物 `dist-exe/`，已 gitignore）

## 2. 默认模型 = deepseek-v4-pro（用户 patch 层）

不在源码改动，而是写入 harness 的**用户覆盖层**，跨上游更新保留：

- `~/.dsh/profiles/web/cordis.patch.yml`
- `~/.dsh/profiles/headless/cordis.patch.yml`

两者均含：

```yaml
- id: agent-default-model
  name: '@deepseek-ai/dsh-agent-default-model'
  config:
    provider: deepseek-official
    model: deepseek-v4-pro
```

源码 `packages/bundle/base/cordis.patch.yml` 保持上游默认 `deepseek-v4-flash`。
验证：`pnpm dsh --profile web --dump-config` 应显示 `model: deepseek-v4-pro`。

## 3. 已知坑：exe 构建后 `pnpm dsh` 报错 [已证实·隔离复现]

**症状（已证实）**：执行 `build-exe-for-python-sdk.ts` 之后，`pnpm dsh` 启动前 pnpm
的 `verify-deps-before-run` 会触发 `install --production`，随后报错：

```
[ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY] Aborted removal of modules directory due to no TTY
# 或（CI=true 时）
Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'lefthook' ... scripts/install-lefthook.mjs
```

**根因（已证实·2026-08-14 隔离复现实验）**：单独执行 exe 构建内的 deploy 步骤

```sh
pnpm --filter dsh-jsonrpc-agent-pkg deploy --legacy --prod \
  --config.node-linker=hoisted --config.auto-install-peers=false \
  --config.link-workspace-packages=true <staging>
```

即可复现。实验结论：

- deploy 步骤**不修改** `pnpm-lock.yaml`、`.modules.yaml`（哈希不变、仍为 `isolated`）、
  任何被跟踪文件，也不删除 `lefthook`。
- 污染点位于 pnpm 的**仓库外全局状态**（store `index.db`，`/Users/apple/Library/pnpm/store/v11/`）。
- 该状态失步使 `pnpm dsh` 的 `verify-deps-before-run` 判定 node_modules 需重铺，
  触发 `install --production`（跳过 devDependencies → 缺 `lefthook` → postinstall 失败），
  且无 TTY 时先卡在 `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`。

**修复（已证实）**：

```sh
CI=true pnpm install
```

`CI=true` 允许 pnpm 无 TTY 地重铺 node_modules；完整 install 恢复 devDependencies。
此后 `pnpm dsh` 恢复正常。**每次重跑 exe 构建后建议补一次该命令。**

## 4. 密钥与凭据

- `DEEPSEEK_API_KEY` 存于仓库根 `.env`（已被 `.gitignore` 排除，勿提交）。
- 实际对话/编码需该 key；无 key 时 Web UI 可启动但模型调用失败。

## 5. macOS 平台限制

- `native/landlock-run`（Linux Landlock 沙箱）在 macOS 不可用，为 `optionalDependencies`
  自动跳过——进程沙箱隔离能力仅 Linux 提供，其余功能不受影响。
