---
name: magazine-layout-formatter
description: 暖纸杂志排版引擎。将 Markdown 文章自动转换为温暖编辑风格的杂志感 HTML 排版。 触发词：杂志排版、暖纸风格、杂志风格、温暖编辑风格、排版成杂志、格式化为杂志、转为阅读版。
  This skill should be used when the user asks to format articles into a warm magazine
  editorial layout.
---


# 暖纸杂志排版引擎

将 Markdown 格式的知乎文章/公众号长文转换为杂志风格的 HTML 排版文件。
基于暖纸背景 + 赤陶/墨青双主色设计系统，支持完整的排版元素。

## 触发条件

用户使用以下任意关键词时自动触发：
"杂志排版""暖纸风格""杂志风格""温暖编辑风格""排版成杂志""格式化为杂志""转为阅读版""杂志感""做成杂志"

## 核心能力

1. 读取 Markdown 原文
2. 去除所有 Markdown 语法标记（#、**、>、|表格|、``` 等）
3. 映射内容到设计系统对应的 HTML 结构
4. 输出完整的单文件 HTML（含内联 CSS 和响应式适配）
5. 保存为 .html 文件

## 设计系统规范

完整的设计系统定义见 `assets/design-system.css`，核心要素：

### 色彩
| 角色 | 色值 | 用途 |
|------|------|------|
| 暖纸背景 | #FBF7F0 | 页面主背景 |
| 页面外背景 | #F0E8DA | body 背景 |
| 赤陶主色 | #C4735A | 章节标题下划线、强调文字、星级 |
| 墨青辅色 | #3D5A6E | 文章标题、表格表头、公式 |
| 卡片背景 | #F5EFE6 | 引用块、行动卡、双栏卡片 |
| 正文主色 | #2C2420 | 段落文字 |
| 正文辅色 | #5C5048 | 辅助文字、斜体 |

### 字体
- 标题：衬线字体 Noto Serif SC / STSong / SimSun / Songti SC
- 正文：无衬线 PingFang SC / Hiragino Sans GB / Microsoft YaHei
- 公式：等宽 SF Mono / Menlo / Consolas
- 正文 17px，行高 1.85

### 排版元素映射规则

| Markdown 原元素 | 杂志排版 HTML 结构 |
|----------------|-------------------|
| `# 文章标题` | `.article-title`（墨青，24px，衬线字体） |
| `## 章节标题` | `.chapter-title`（赤陶，20px，底部3px赤陶下划线，inline-block） |
| `### 子章节` | `.sub-chapter-title`（墨青，17px，左侧3px赤陶竖线） |
| `> 引用` | `.quote-card`（卡片背景，左侧4px色条，斜体，padding 20px 24px） |
| `| 表格 |` | `.data-table`（墨青表头白字，偶数行浅背景，悬停微高亮） |
| `**强调**` | `.emphasis`（赤陶色加粗）或 `.emphasis-ink`（墨青色加粗） |
| `- 列表` | `ul.styled` 或 `.point-list` |
| `1. 有序列表` | `ol.styled` |
| `---` | `.article-divider`（◇ ◇ ◇ 分隔装饰） |

### 特殊组件

1. **能力对比表**：表格 + `.star-rating`（星级）+ `.tag-overvalued`（高估/赤陶标签）/ `.tag-undervalued`（低估/墨青标签）
2. **双栏对比**：`.dual-col` CSS Grid + `.col-card`
3. **行动卡**：`.action-card`（卡片背景+边框，6px圆角）
4. **红黄绿三区卡片**：`.zone-card.red/.yellow/.green` + `.zone-label`
5. **公式块**：`.formula-block`（卡片背景+赤陶虚框+等宽字体+居中）

## 工作流程

### Step 1: 读取原文
获取用户提供的 Markdown 文件路径，读取全部内容。

### Step 2: 解析结构
识别文章标题（`#`）、章节标题（`##`）、子章节（`###`）、引用块（`>`）、表格（`|`）、列表、代码块、加粗文本、分割线。

### Step 3: 映射到 HTML
按照上述映射规则，将每个 Markdown 元素转换为对应的 HTML 结构。

注意：
- 连续多个引用块可合并为一个 `.quote-card`
- 连续多个 `- ` 列表项可保持为列表结构
- 表格中如含星级符号 ★，替换为 `<span class="star-rating">★★★★★</span>`
- 能力对比表中"高估"用 `.tag-overvalued`，"低估"用 `.tag-undervalued`
- 三区（红黄绿）禁区使用 `.zone-card`

### Step 4: 嵌入设计系统
在 HTML `<head>` 中嵌入完整 CSS（读取 `assets/design-system.css` 内容）。

### Step 5: 输出文件
保存为 `.html` 文件到用户指定位置（默认桌面），文件名格式：`杂志文选_文章标题.html`。

### Step 6: 多篇合并
如涉及多篇文章，合并到单文件，篇间使用 `.article-divider`（◇ ◇ ◇）分隔。

## 输出规范

```
输出结构：
<!DOCTYPE html>
<html lang="zh-CN">
<head>完整 CSS 设计系统</head>
<body>
  <div class="page">
    <div class="series-header">系列页眉（可选）</div>
    <!-- 文章 1 -->
    <div class="article-title">...</div>
    <div class="article-subtitle">...</div>
    <!-- 正文内容 -->
    <div class="article-divider">◇ ◇ ◇</div>
    <!-- 文章 2 ... -->
  </div>
</body>
</html>
```

## 注意事项

1. 只处理纯文本排版，不生成配图
2. 移动端自适应：@media (max-width: 768px) 自动切换
3. 中文引号保持原样，不转换
4. 原文中的 emoji 保留
5. 确保 HTML 结构完整闭合
6. 处理完后告知用户文件保存位置
