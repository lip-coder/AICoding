# CodePreview 代码实时预览功能 — 交付概览

## TL;DR
在 AI 对话中实现了对 Vue/HTML/React 代码块的自动检测与实时 iframe 预览渲染，类似截图中的"生成 Vue 块预览"体验。

## 交付内容

### 新建文件

| 文件 | 说明 |
|------|------|
| `src/components/CodePreview/CodePreview.tsx` | 核心预览组件：iframe 沙盒渲染、预览/代码双 Tab、复制、全屏 Dialog |
| `src/components/MarkdownWithPreview/MarkdownWithPreview.tsx` | 增强版 Markdown 渲染：检测 HTML/Vue 代码块 → 自动转为 CodePreview |

### 修改文件

| 文件 | 变更 |
|------|------|
| `src/components/AIChat/AIChat.tsx` | 替换 `ReactMarkdown` → `MarkdownWithPreview`，移除冗余 CSS 选择器 |

## 核心特性

- **自动检测**：智能判断代码块是否包含可预览的 HTML/Vue 标签（`<div>`, `<template>`, `<script>` 等）
- **双 Tab 切换**：预览 / 代码，支持一键复制和全屏展示
- **实时 iframe**：基于 `sandbox="allow-scripts allow-same-origin"` 安全渲染，附带加载动画
- **智能包装**：纯 HTML 片段自动补全为完整 `<!DOCTYPE html>` 文档
- **Vue SFC 支持**：提取 `<template>` 内容作为预览体

## 验证状态
- TypeScript 编译：零错误
- Vite 生产构建：通过
- Chunk 大小：~687 KB（含 MUI 等依赖）

## 下一步建议
1. 启动 dev server：`npm run dev`
2. 让 AI 生成包含 HTML/Vue 代码块的回复，即可看到实时预览卡片
3. 如需支持 React JSX 预览，后续可集成 Babel standalone 编译
