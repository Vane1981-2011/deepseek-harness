# Agent Note: docparse 能力 seam——块窗口组装、整读门控与格式扩展点

Status: implemented

[English](2026-08-17-docparse-capability-seam.md) | 中文

## 问题

harness（智能体框架）需要把本地文档解析为模型可读的规范化块，且要覆盖众多文件格式。这是一个[能力 seam](../../../../.agents/notes/implemented/architecture/2026-06-13-capability-seams.md)：Service Definition 持有 `ctx.docparse`，Service Provider 注册格式适配器，Consumer 暴露面向模型的工具。随之而来有三个设计张力。

其一，解析器适配器必须产出规范化块，但不能让每个提供方重复实现窗口逻辑。其二，有些格式可以流式读取，有些必须整读文件或解压 zip 归档，因此内存上限必须在适配器运行前强制执行。其三，格式 id 既是运行时注册表键，又是面向模型的枚举，其扩展性姿态必须一次性选定。

## 决策

该 seam 以三个包交付——`dsh-docparse`（Service Definition）、`dsh-docparse-local`（十一个适配器）、`dsh-tool-docparse`（Consumer），并作出如下决策：

**块窗口组装与块工具函数放在服务包中。** `blockChars`、`splitBlock`、`blockPreview`、`span` 与 `paragraph` 位于 `dsh-docparse`，`DocumentParseService.parse` 在适配器的 `ParseEvent` 流之上组装所请求的窗口（`blockOffset`/`maxBlocks`/`maxBlockChars`，切分超大块并设置 `truncated`）。适配器只流式产出原始事件，从不分页或做预算。这固定了依赖方向：提供方导入服务（类型与辅助函数），绝不反向，因此提供方保持为轻量解析器，窗口语义只有一个所有者。

**`requiresWholeFile` 按 `maxFileBytes` 门控整读格式。** 当解析器在内存中持有完整输入时，`DocumentFormat` 标记 `requiresWholeFile: true`。`parse` 先 stat 路径，当此类格式的磁盘大小超过 `Config.maxFileBytes`（默认 64 MiB）时，在流式解析前抛出 `file-too-large`。该门控按请求执行，只依赖文件 stat 与格式标记，因此流式格式（`text`、`csv`）绝不会因大小被拒，而整读解析器会被拒。

**`inflated-too-large` zip 守卫借助 `DocumentParseOptions` seam 扩展。** `maxFileBytes` 约束压缩归档，但小 zip 可以声明巨大的未压缩载荷。服务把 `Config.maxInflatedBytes`（默认 256 MiB）经 `parse(path, signal, options)` 转发给每个适配器，zip 适配器（`docx`/`xlsx`/`odt`）在真正解压前，把 `zipUncompressedSize`——只遍历 central-directory、不实际解压——与它比较，超出则抛出 `inflated-too-large`。该选项是服务持有的上限，请求无法覆盖。

**不变式伴生插件为空。** `dsh-docparse`、`dsh-docparse-local` 与 `dsh-tool-docparse` 各附带一个 `./invariant` 伴生插件，其安装器是 no-op，并带逐包的「No runtime invariant:」原因。该 seam 不发布任何与顺序无关的注册流：格式与工具注册作用域绑定到 fiber，其销毁由各包的 HMR 安全测试证明，因此不存在不变式可检查、却又不会重新引入空伴生插件所要避免的挂载顺序依赖的事件/数据关系。

**`scan` 默认只覆盖已注册扩展名。** 不带 `patterns` 的 `scan` 只匹配扩展名被某个已注册格式认领的文件，因此扩展名无法识别的文件会被跳过，且从不计入失败。这让默认行为既廉价又真实（只有当 seam 能说明文件是什么时才上报）；想要让无法识别的文件出现的调用方传入 `patterns: ['*']`。

**`DocumentFormatId` 是封闭联合，而非开放提供方 id。** 十一个 id 位于 `DOCUMENT_FORMAT_IDS as const` 中，因此 `DocumentFormat.id`、`detectFormat` 的返回、`parse` 的 `format` 字段与工具的 `format` 枚举共享同一编译期联合。全新的格式 id 是对 `dsh-docparse` 的编译期强制加宽，与 `WebFetchBody` 的封闭联合一致；针对已有 id 的提供方（例如云端 OCR 的 `pdf` 适配器）可自由替换。因此格式注册表是*格式*扩展点，而非*提供方*扩展点，因为 id 会到达面向模型的工具枚举，必须保持穷举枚举。

## 已考虑的替代方案

- **开放字符串格式 id（web 提供方 id 的模式）**——被拒，因为 id 不仅是注册表键，还是面向模型的枚举（`parse_document` 的 `format`）与返回类型判别（与 `detectedBy` 配对的 `id`）；开放字符串会移除工具 schema 与 `detectFormat` 封闭结果的穷举性，换来该 seam 并不消费的运行时可插拔性。
- **窗口组装放在每个适配器中**——被拒，因为每个解析器都会重复 `blockOffset`/`maxBlocks`/`maxBlockChars` 与切分/截断逻辑，重复窗口约定并让提供方偏离它。
- **整个 seam 用单包**——被拒，因为 Service Definition、提供方与 Consumer 各自独立演进（更换格式适配器不得扰动工具 schema），依据[能力 seam Note](../../../../.agents/notes/implemented/architecture/2026-06-13-capability-seams.md)。
- **对 `formats()` 做非空不变式**——被拒，因为格式注册顺序绑定 fiber 且依赖销毁，与顺序无关的检查没有稳定流可观察；空伴生插件诚实地说明这一点，而非提供假阳性不变式。

## 后果

提供方保持轻量（原始 `ParseEvent` 流），窗口、检测与字节上限语义在 `dsh-docparse` 中只有一个所有者。代价是全新格式 id 是对 Service Definition 的编译期强制变更，而非即插即用的插件；针对已有 id 的替换适配器仍可即插即用。封闭联合还意味着十一个 id 单一来源于 `DOCUMENT_FORMAT_IDS`，因此工具 schema 与注册表不会漂移。空不变式伴生插件在源码中说明为何该 seam 没有与顺序无关的注册流，`scan` 默认值记录了「跳过而非失败」的约定——调用方必须以 `patterns: ['*']` 覆盖它才能让无法识别的文件出现。
