---
name: comic-layout-engine
description: 漫画排版引擎 v2.0 — 时光中的留声机绘本 · 自动化排版与质检系统。文字边界约束(自动换行+字号自适应+画布强制约束)、人物避让(中央区域检测+安全边距)、对比度保障(背景灰度采样+自适应文字色)、分区排版(标题/旁白/对话)。九项质检门禁(C1-C9)。统一章节生成器。触发词：绘本排版、漫画文字、留声机生图、气泡跟随、文字边界、排版质检、comic layout、留声机章节、生成留声机
---


# 🎨 漫画布局引擎 v2.0 · Comic Layout Engine

> **定位**: 时光中的留声机绘本 · 统一排版与质检系统
> **管道**: Phase 1a(生图) → Phase 1b(灰度化) → Phase 2(质检 C1-C9) → Phase 3(智能排版)
> **代码**: `~/dshProject/comic_layout_engine.py` · `auto_check.py` · `liusehngji_chapter_gen.py`
> **治理**: AGENTS.md §12.9.0c · 系统默认管道 · 任意新建对话自动应用

---

## 核心能力

| 能力 | 说明 | 实现 |
|:-----|:-----|:-----|
| **文字边界约束** | 自动换行(≤12字/行) + 字号自适应(二分搜索最优) + 画布边界强制(距边缘≥30px) | `_wrap_text_cjk()` `_fit_font_size()` `_check_within_canvas()` |
| **人物避让** | 中央50%区域检测 + 安全边距(≥80px) + 面部遮挡防护 | `_validate_no_face_overlap()` `_find_safe_margin()` |
| **对比度保障** | 背景灰度采样 + 自适应文字色(Δ≥40) | `_sample_bg_luminance()` `_adjust_text_color()` |
| **分区排版** | 标题→顶部居中 · 旁白→左侧(x:0.012-0.227) · 对话→右侧(x:0.75-0.963) · 「」包裹 | `layout_title()` `layout_narration()` `layout_dialogue()` |
| **四人物样式** | 夏沫(细线#1A1A1A,26px) · 夏木(中粗#050505,28px) · 外婆(柔线#141414,26px) · 外公(粗线#000000,30px) | CHARACTER_STYLES 自动匹配 |
| **九项质检** | C1-C6(基础) + C7(文字边界) + C8(对比度) + C9(中央人物区) | `auto_check.py` v2.0 |
| **统一生成器** | 一键执行完整 Phase 1→2→3 管道 | `liusehngji_chapter_gen.py` |

---

## 使用方式

### 1. 排版现有图片

```bash
python3 ~/dshProject/comic_layout_engine.py \
  <输入图.png> <输出图.png> [zones.json]
```

**zones.json 格式**:
```json
{
  "title": "第一章  豆浆机的嗡鸣",
  "narration": ["旁白第一行", "旁白第二行"],
  "dialogue": [
    {"text": "妈，我走了。", "character": "夏沫"},
    {"text": "把鸡蛋吃了。", "character": "夏木"}
  ]
}
```

### 2. 质检图片

```bash
# 基础质检 (C1-C6, 生图后)
python3 ~/dshProject/auto_check.py <图片.png>

# 完整质检 (C1-C9, 排版后)
python3 ~/dshProject/auto_check.py <图片.png> --post-layout
```

### 3. 生成章节

```bash
# 列出所有章节
python3 ~/dshProject/liusehngji_chapter_gen.py list

# 生成指定章节 (完整 Phase 1→2→3)
python3 ~/dshProject/liusehngji_chapter_gen.py 1
```

---

## 质检门禁

| # | 检查项 | 阈值 | 阻断 |
|:--:|:-----|:-----|:--:|
| C1 | 文件存在 | — | ✅ 是 |
| C2 | 文件大小 | ≥100KB | ✅ 是 |
| C3 | 有效图片 | PIL可解析 | ✅ 是 |
| C4 | 尺寸充足 | ≥800px | ✅ 是 |
| C5 | 灰度纯度 ⭐ | ≥95% | ✅ 是 |
| C6 | 对比度 | 有暗+亮区 | ❌ 否 |
| C7 🆕 | 文字边界 | 距边缘≥30px | ❌ 否 |
| C8 🆕 | 文字对比度 | Δ≥40 | ❌ 否 |
| C9 🆕 | 中央人物区 | 侵入<28%(含线条噪声容差) | ❌ 否 |

---

## 约束与铁律

1. **逐张确认制** (§12.8): 每次仅生成一张，禁止批量生成
2. **v5模板不可精简**: 画种锚定+技术品质词必须逐字注入
3. **四人物标准形象卡**: 每章出场角色必须拷贝对应标准描述
4. **纯黑白灰阶**: 绝对禁止任何彩色
5. **零气泡·零AI文字**: 生图不含文字，全部由PIL排版引擎叠加
6. **父亲面部的负空间**: 脸永不出现在画面内

---

## 输出规范

- 排版完成 → 打印文字块统计 (越界/对比度/侵入 三项)
- 质检通过 → C1-C9 全绿; 不通过 → 标注偏差后继续
- 章节生成 → `~/Desktop/时间留声机/留声机_第N章_标题.png`
