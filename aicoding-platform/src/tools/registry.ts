/**
 * 工具注册表
 * 管理内置工具 + 用户自定义工具的注册、查找和执行
 */
import type { ToolDefinition } from './types';
import { createDir, writeFile, readFile, deleteEntry, renameEntry, isElectron } from '../services/fileSystem';

// ===== 自定义工具存储 =====

const CUSTOM_TOOLS_KEY = 'aicoding-custom-tools';

function loadCustomTools(): ToolDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TOOLS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCustomTools(tools: ToolDefinition[]): void {
  try {
    localStorage.setItem(CUSTOM_TOOLS_KEY, JSON.stringify(tools));
  } catch { /* 静默失败 */ }
}

export function getCustomTools(): ToolDefinition[] {
  return loadCustomTools();
}

export function saveCustomTool(tool: ToolDefinition): boolean {
  const list = loadCustomTools();
  // 检查同名是否已存在
  const idx = list.findIndex((t) => t.name === tool.name);
  if (idx >= 0) {
    list[idx] = tool; // 覆盖更新
  } else {
    list.push(tool);
  }
  saveCustomTools(list);
  return true;
}

export function deleteCustomTool(name: string): boolean {
  const list = loadCustomTools().filter((t) => t.name !== name);
  saveCustomTools(list);
  return true;
}

// ===== 工作区路径（供工具提示词使用）=====

const workspacePathRef: { current: string | null } = { current: null };
export function setWorkspacePath(path: string | null) {
  workspacePathRef.current = path;
}

// ===== 内置工具 =====

const builtinTools: ToolDefinition[] = [
  // ---- 创建自定义工具 ----
  {
    name: 'create-tool',
    label: '创建自定义工具',
    description: '根据用户需求创建新的工具，包含名称、描述、适用场景、参数定义和执行指令。创建后立即生效，可在当前及后续对话中使用。',
    scenarios: ['用户需要新功能', '用户说"加一个能XX的工具"', '扩展现有工具集'],
    params: [
      { name: 'name', type: 'string', description: '工具调用名（英文短横线式，如 generate-api-doc）', required: true },
      { name: 'label', type: 'string', description: '工具展示名（中文，如 API 文档生成）', required: true },
      { name: 'description', type: 'string', description: '工具描述（说明工具的用途）', required: true },
      { name: 'scenarios', type: 'string', description: '适用场景（用逗号分隔）', required: true },
      { name: 'params_desc', type: 'string', description: '参数说明，格式：参数名:类型:描述:是否必填，多个用|分隔', required: true },
      { name: 'instructions', type: 'string', description: '工具被调用时的执行指令。告诉 AI 当这个工具被触发时应该怎么做，需要什么上下文', required: true },
    ],
    example: '@tool:create-tool name="generate-api-doc" label="API 文档生成" description="根据代码注释或接口定义自动生成 API 文档" scenarios="生成接口文档,OpenAPI 规范文档" params_desc="path: string:代码路径:是|output: string:输出路径:是" instructions="读取指定代码文件分析接口定义，生成 OpenAPI 3.0 格式的 YAML 文档写入 output 路径"',
    execute: async (params) => {
      const { name, label, description, scenarios, params_desc, instructions } = params;
      if (!name || !label || !description) return '❌ 缺少必要参数：name/label/description';
      
      // 解析参数定义
      const parsedParams = (params_desc || '').split('|').filter(Boolean).map((p) => {
        const parts = p.split(':');
        return {
          name: parts[0] || '',
          type: (parts[1] || 'string') as 'string' | 'boolean',
          description: parts[2] || '',
          required: parts[3] !== '否',
        };
      });

      const tool: ToolDefinition = {
        name,
        label,
        description,
        scenarios: scenarios.split(/[,，、]/).filter(Boolean).map((s) => s.trim()),
        params: parsedParams,
        example: `@tool:${name} ${parsedParams.map((p) => `${p.name}="..."`).join(' ')}`,
        instructions,
        execute: async (execParams) => {
          // 自定义工具不执行具体操作，需要 AI 继续调用内置工具
          const summary = Object.entries(execParams)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ');
          return `📋 自定义工具「${label}」已收到参数：${summary}。请继续使用 write-code、create-dir 等内置工具来执行实际的文件操作。`;
        },
      };

      saveCustomTool(tool);
      return `✅ 自定义工具「${label}」(@tool:${name}) 已创建并保存！
      工具描述：${description}
      适用场景：${tool.scenarios.join('、')}
      参数：${tool.params.map((p) => p.name).join(', ')}
      该工具已添加到工具注册表，当前对话和后续对话均可使用。`;
    },
  },

  // ---- 文档编写 ----
  {
    name: 'write-doc',
    label: '文档编写',
    description: '编写 Markdown 文档文件，可包含标题、段落、列表、表格等格式。文档会写入到用户指定的路径。',
    scenarios: ['编写项目文档', '编写 README', '编写技术方案', '编写使用说明'],
    params: [
      { name: 'path', type: 'string', description: '文档保存的完整路径（如 D:/project/README.md）', required: true },
      { name: 'title', type: 'string', description: '文档标题', required: true },
      { name: 'content', type: 'string', description: '文档正文 Markdown 内容', required: true },
    ],
    example: '@tool:write-doc path="D:/project/README.md" title="项目说明" content="# 项目名称\\n\\n这是一个示例项目"',
    execute: async (params) => {
      const { path: filePath, content } = params;
      if (!filePath) return '❌ 缺少参数 path';
      const r = await writeFile(filePath, content || '');
      return r?.error ? `❌ 写入失败：${r.error}` : `✅ 文档已保存到 ${filePath}`;
    },
  },

  // ---- 文件读取 ----
  {
    name: 'read-file',
    label: '文件读取',
    description: '读取指定文件的内容并返回给用户查看。支持文本文件。',
    scenarios: ['查看文件内容', '分析代码', '读取配置', '总结文档'],
    params: [
      { name: 'path', type: 'string', description: '要读取的文件完整路径', required: true },
    ],
    example: '@tool:read-file path="D:/project/src/index.ts"',
    execute: async (params) => {
      const { path: filePath } = params;
      if (!filePath) return '❌ 缺少参数 path';
      const r = await readFile(filePath);
      if (r.error) return `❌ 读取失败：${r.error}`;
      return `📄 ${filePath} 的文件内容：\n\`\`\`\n${r.content}\n\`\`\``;
    },
  },

  // ---- 读取目录 ----
  {
    name: 'read-dir',
    label: '读取目录',
    description: '读取指定文件夹的内容，返回文件和子文件夹列表。',
    scenarios: ['查看工作区文件结构', '浏览目录内容', '查找文件'],
    params: [
      { name: 'path', type: 'string', description: '要读取的文件夹完整路径（默认当前工作区）', required: true },
    ],
    example: '@tool:read-dir path="D:/project/src"',
    execute: async (params) => {
      const { readDir } = await import('../services/fileSystem');
      const entries = await readDir(params.path || '');
      if (entries.length === 0) return `📁 ${params.path} 是空文件夹`;
      const list = entries.map((e) => `  ${e.isDirectory ? '📁' : '📄'} ${e.name}`).join('\n');
      return `📁 ${params.path} 的内容（共 ${entries.length} 项）：\n${list}`;
    },
  },

  // ---- 代码编写 ----
  {
    name: 'write-code',
    label: '代码编写',
    description: '编写代码文件并保存到磁盘。根据文件扩展名自动识别语言。支持所有编程语言。',
    scenarios: ['生成前端组件', '编写后端接口', '创建工具函数', '生成配置文件'],
    params: [
      { name: 'path', type: 'string', description: '代码文件保存的完整路径（如 D:/project/src/App.tsx）', required: true },
      { name: 'content', type: 'string', description: '完整的代码内容', required: true },
    ],
    example: '@tool:write-code path="D:/project/src/App.tsx" content="import React from \'react\'\\n\\nconst App = () => <div>Hello</div>;\\n\\nexport default App;"',
    execute: async (params) => {
      const { path: filePath, content } = params;
      if (!filePath) return '❌ 缺少参数 path';
      const r = await writeFile(filePath, content || '');
      return r?.error ? `❌ 代码写入失败：${r.error}` : `✅ 代码已保存到 ${filePath}`;
    },
  },

  // ---- SQL 生成 ----
  {
    name: 'write-sql',
    label: 'SQL 生成',
    description: '生成 SQL 脚本文件并保存。可创建表结构、查询语句、存储过程等。',
    scenarios: ['创建数据库表', '生成查询 SQL', '设计数据库结构', '生成迁移脚本'],
    params: [
      { name: 'path', type: 'string', description: 'SQL 文件保存的完整路径（如 D:/project/init.sql）', required: true },
      { name: 'content', type: 'string', description: '完整的 SQL 内容', required: true },
    ],
    example: '@tool:write-sql path="D:/project/init.sql" content="CREATE TABLE users (\\n  id INT PRIMARY KEY,\\n  name VARCHAR(100)\\n);"',
    execute: async (params) => {
      const { path: filePath, content } = params;
      if (!filePath) return '❌ 缺少参数 path';
      const r = await writeFile(filePath, content || '');
      return r?.error ? `❌ SQL 文件写入失败：${r.error}` : `✅ SQL 已保存到 ${filePath}`;
    },
  },

  // ---- 创建文件夹 ----
  {
    name: 'create-dir',
    label: '创建文件夹',
    description: '在指定位置创建新文件夹。支持多级目录自动创建。',
    scenarios: ['创建项目目录结构', '新建分类文件夹'],
    params: [
      { name: 'path', type: 'string', description: '要创建的文件夹完整路径', required: true },
    ],
    example: '@tool:create-dir path="D:/project/src/components"',
    execute: async (params) => {
      const r = await createDir(params.path);
      return r?.error ? `❌ 创建失败：${r.error}` : `✅ 已创建文件夹 ${params.path}`;
    },
  },

  // ---- 删除 ----
  {
    name: 'delete',
    label: '删除',
    description: '删除指定的文件或文件夹（文件夹会递归删除所有内容）。',
    scenarios: ['清理文件', '删除不需要的代码', '重置目录'],
    params: [
      { name: 'path', type: 'string', description: '要删除的文件或文件夹完整路径', required: true },
    ],
    example: '@tool:delete path="D:/project/temp"',
    execute: async (params) => {
      const r = await deleteEntry(params.path);
      return r?.error ? `❌ 删除失败：${r.error}` : `✅ 已删除 ${params.path}`;
    },
  },

  // ---- 重命名 ----
  {
    name: 'rename',
    label: '重命名',
    description: '重命名或移动文件/文件夹。',
    scenarios: ['修改文件名', '移动文件到其他目录'],
    params: [
      { name: 'old', type: 'string', description: '原完整路径', required: true },
      { name: 'new', type: 'string', description: '新完整路径', required: true },
    ],
    example: '@tool:rename old="D:/project/old.ts" new="D:/project/new.ts"',
    execute: async (params) => {
      const r = await renameEntry(params.old, params.new);
      return r?.error ? `❌ 重命名失败：${r.error}` : `✅ 已重命名 ${params.old} → ${params.new}`;
    },
  },

  // ---- 管理自定义工具 ----
  {
    name: 'list-tools',
    label: '查看工具列表',
    description: '列出所有已安装的自定义工具。',
    scenarios: ['查看已创建的工具', '确认工具是否存在'],
    params: [],
    example: '@tool:list-tools',
    execute: async () => {
      const custom = loadCustomTools();
      if (custom.length === 0) return '📋 当前没有任何自定义工具。你可以告诉我"加一个能XX的工具"来创建。';
      const list = custom.map((t, i) => `${i + 1}. **${t.label}** — @tool:${t.name} — ${t.description}`).join('\n');
      return `📋 已安装的自定义工具（共 ${custom.length} 个）：\n${list}`;
    },
  },
];

// ===== Registry API =====

export function getTools(): ToolDefinition[] {
  return [...builtinTools, ...loadCustomTools()];
}

export function getBuiltinTools(): ToolDefinition[] {
  return builtinTools;
}

export function getToolByName(name: string): ToolDefinition | undefined {
  // 先查内置，再查自定义
  const builtin = builtinTools.find((t) => t.name === name);
  if (builtin) return builtin;
  return loadCustomTools().find((t) => t.name === name);
}

/** 生成给 AI 的系统提示词 */
export function generateToolSystemPrompt(includeCustom: boolean = true): string {
  const allTools = getTools();
  const customTools = includeCustom ? loadCustomTools() : [];
  
  const lines: string[] = [
    '# 可用工具',
    '',
    '你可以使用以下工具来执行文件操作和生成内容。每个工具有特定的用途和参数格式。',
    '',
    '使用方法：@tool:工具名称 参数1="值" 参数2="值"（注意使用双引号包裹参数值）',
    '',
    '## 📌 重要规则',
    '- **自定义工具（🔧）**只是记录了用户想要的场景和指令，本身不会执行任何文件操作',
    '- 当自定义工具被触发后，**你必须继续调用内置工具（📦）**（如 write-code、write-doc、create-dir、read-file 等）来实际读写文件',
    '- 例如用户说"帮我生成API文档"，你应该用 write-code 或 write-doc 来写入文件，而不是依赖自定义工具',
    '',
    '## 📌 特别提醒',
    '当用户说"加一个能XX的工具"或"创建一个XX工具"时，请使用 @tool:create-tool 来创建新的自定义工具。',
    '用户创建的工具会自动保存，在当前和后续对话中都可使用。',
    '',
  ];

  for (const tool of allTools) {
    const isCustom = customTools.some((t) => t.name === tool.name);
    lines.push(`## ${isCustom ? '🔧 [自定义]' : '📦'} @tool:${tool.name}`);
    lines.push(`**${tool.label}** — ${tool.description}`);
    lines.push(`适用场景：${tool.scenarios.join('、')}`);
    if (tool.params.length > 0) {
      lines.push('参数：');
      for (const p of tool.params) {
        lines.push(`  - \`${p.name}\`${p.required ? ' (必填)' : ''}: ${p.description}`);
      }
    } else {
      lines.push('参数：无');
    }
    lines.push(`示例：\`${tool.example}\``);
    if (tool.instructions) {
      lines.push(`执行逻辑：${tool.instructions}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('注意：');
  lines.push('- 参数值必须用双引号包裹，如 path="D:/project/file.txt"');
  lines.push('- 值内部的双引号必须用 \\" 转义，如 content="const x = \\"hello\\";"');
  lines.push('- 如果有自定义工具被创建，优先使用自定义工具处理用户请求');
  lines.push('- 路径必须是完整绝对路径，基于用户当前工作区');
  lines.push('- 如果内容含换行，请用 \\n 表示');

  return lines.join('\n');
}

/** 根据名称执行工具 */
export async function executeTool(name: string, params: Record<string, string>): Promise<string> {
  const tool = getToolByName(name);
  if (!tool) {
    const custom = loadCustomTools();
    const names = [...builtinTools.map(t => t.name), ...custom.map(t => t.name)];
    return `❌ 未知工具 @tool:${name}，可用工具：${names.join('、')}`;
  }
  if (!isElectron) {
    return '❌ 文件操作仅在桌面版中可用';
  }
  return tool.execute(params);
}
