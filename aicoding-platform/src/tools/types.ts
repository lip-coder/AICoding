/**
 * 工具系统类型定义
 */

export interface ToolParam {
  name: string;
  type: 'string' | 'boolean';
  description: string;
  required: boolean;
}

export interface ToolDefinition {
  /** 工具名称（用于 @tool:） */
  name: string;
  /** 工具展示名 */
  label: string;
  /** 工具描述（给 AI 看） */
  description: string;
  /** 适用场景提示 */
  scenarios: string[];
  /** 参数定义 */
  params: ToolParam[];
  /** 参数示例 */
  example: string;
  /** 执行逻辑说明（自定义工具的指令提示） */
  instructions?: string;
  /** 执行函数 */
  execute: (params: Record<string, string>) => Promise<string>;
}

/** 生成给 AI 看的工具文档 */
export function generateToolPrompt(tools: ToolDefinition[]): string {
  return tools.map((t) => {
    const paramDocs = t.params
      .map((p) => `  - ${p.name}${p.required ? ' (必填)' : ' (可选)'}: ${p.description}`)
      .join('\n');
    return `### ${t.label} (@tool:${t.name})
适用场景：${t.scenarios.join('、')}
${t.description}
参数：
${paramDocs}
示例：${t.example}`;
  }).join('\n\n');
}
