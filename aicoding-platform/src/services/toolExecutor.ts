/**
 * AI 工具执行器
 *
 * 解析 AI 回复中的 @tool: 命令，通过工具注册表执行操作，
 * 并在对话中显示结构化结果。
 *
 * @tool:write-doc path="D:/project/readme.md" title="说明" content="# Hello"
 * @tool:write-code path="D:/project/app.ts" content="const x = 1"
 * @tool:read-file path="D:/project/data.txt"
 * @tool:write-sql path="D:/project/init.sql" content="SELECT * FROM users"
 * @tool:create-dir path="D:/project/src"
 * @tool:delete path="D:/project/temp"
 * @tool:rename old="D:/project/a.ts" new="D:/project/b.ts"
 */

import { executeTool } from '../tools/registry';

export interface ToolCommand {
  action: string;
  params: Record<string, string>;
}

export interface ToolResult {
  command: ToolCommand;
  success: boolean;
  message: string;
}

// 匹配 @tool:action key="value" key2="value2"（value 中允许 \" 转义）
const TOOL_REGEX = /@tool:(\w[\w-]*)\s*((?:\w+="(?:[^"\\]|\\.)*"(?:\s+|$))*)/g;

/** 解析 AI 回复中的所有 @tool: 命令 */
export function parseToolCommands(text: string): ToolCommand[] {
  const commands: ToolCommand[] = [];
  let match: RegExpExecArray | null;

  while ((match = TOOL_REGEX.exec(text)) !== null) {
    const action = match[1];
    const params: Record<string, string> = {};
    const paramStr = match[2];

    // 解析 key="value"（支持 \" 转义）
    const paramRegex = /(\w+)="((?:[^"\\]|\\.)*)"/g;
    let pm: RegExpExecArray | null;
    while ((pm = paramRegex.exec(paramStr)) !== null) {
      // 将转义的 \" 还原为 "
      params[pm[1]] = pm[2].replace(/\\"/g, '"');
    }

    commands.push({ action, params });
  }

  return commands;
}

/** 从文本中移除 @tool: 命令，保留其他 Markdown 内容 */
export function stripToolCommands(text: string): string {
  return text.replace(TOOL_REGEX, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** 执行单个工具命令 */
export async function executeToolCommand(cmd: ToolCommand): Promise<ToolResult> {
  try {
    const message = await executeTool(cmd.action, cmd.params);
    return {
      command: cmd,
      success: !message.startsWith('❌'),
      message,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误';
    return { command: cmd, success: false, message: `❌ 执行失败：${msg}` };
  }
}

/** 批量执行工具命令并返回结果 */
export async function executeToolCommands(commands: ToolCommand[]): Promise<ToolResult[]> {
  const results: ToolResult[] = [];
  for (const cmd of commands) {
    results.push(await executeToolCommand(cmd));
  }
  return results;
}
