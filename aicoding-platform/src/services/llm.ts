/**
 * LLM API 调用服务
 *
 * 支持 OpenAI 兼容格式的聊天补全 API。
 * 兼容：OpenAI, DeepSeek, Qwen (DashScope), GLM-4 (智谱) 等
 */

import type { LLMConfig, ChatMessage } from '../types';

// ===== 导出类型 =====

export interface LLMResponse {
  content: string;
  error?: string;
}

/** 流式响应回调 */
export interface StreamCallbacks {
  onContent: (chunk: string) => void;
  onThinking?: (chunk: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}

// ===== 常量 =====

/** 默认超时时间（毫秒） */
const REQUEST_TIMEOUT = 30_000;
/** 流式请求超时（深度思考可能更长） */
const STREAM_TIMEOUT = 120_000;

// ===== 核心函数 =====

/**
 * 调用 LLM API 发送聊天消息（OpenAI 兼容格式）
 *
 * @param config  - 模型配置（baseUrl, apiKey, name）
 * @param messages - 对话历史（包含用户消息和之前的助手回复）
 * @param signal   - 可选的 AbortSignal，用于取消请求
 * @returns        - 包含回复内容或错误信息的对象
 *
 * @example
 * const result = await sendMessage(activeConfig, [
 *   { id: '1', role: 'user', content: 'Hello', timestamp: '12:00' },
 * ]);
 * console.log(result.content); // AI 回复文本
 */
export async function sendMessage(
  config: LLMConfig,
  messages: ChatMessage[] | Array<{ role: string; content: string }>,
  signal?: AbortSignal
): Promise<LLMResponse> {
  // 构造 AbortController（支持外部 signal 与超时的组合）
  const controller = new AbortController();
  const combinedSignal = signal
    ? composeAbortSignals(signal, controller.signal)
    : controller.signal;

  // 超时定时器
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT);

  try {
    // 规范化 baseUrl：去除尾部斜杠
    const baseUrl = config.baseUrl.replace(/\/+$/, '');
    const url = `${baseUrl}/chat/completions`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.name,
        messages: messages.map((msg: any) => ({ role: msg.role, content: msg.content })),
        stream: false,
      }),
      signal: combinedSignal,
    });

    if (!response.ok) {
      let errorBody = '';
      try {
        errorBody = await response.text();
      } catch {
        // 忽略读取错误 body 时的异常
      }
      const detail = errorBody
        ? ` (${errorBody.slice(0, 200)})`
        : response.statusText
          ? ` (${response.statusText})`
          : '';
      return {
        content: '',
        error: `API 请求失败 (${response.status})${detail}`,
      };
    }

    const data: unknown = await response.json();

    // 解析 OpenAI 兼容格式的响应
    const choices = (data as Record<string, unknown>)?.choices;
    if (!Array.isArray(choices) || choices.length === 0) {
      return {
        content: '',
        error: 'API 返回格式异常：choices 为空',
      };
    }

    const message = (choices[0] as Record<string, unknown>)?.message;
    const content =
      typeof message === 'object' && message !== null
        ? (message as Record<string, unknown>)?.content
        : undefined;

    if (typeof content !== 'string') {
      return {
        content: '',
        error: 'API 返回格式异常：未找到回复内容',
      };
    }

    return { content };
  } catch (err: unknown) {
    // 取消请求不算错误，静默返回空内容
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { content: '' };
    }
    const message =
      err instanceof Error ? err.message : '未知网络错误';
    return {
      content: '',
      error: `连接失败：${message}`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * 流式调用 LLM API（OpenAI 兼容格式），适合深度思考模式
 *
 * 通过 SSE（Server-Sent Events）逐步接收回复内容，
 * 支持 reasoning_content（深度推理过程）和 content（最终回复）。
 *
 * @param config    - 模型配置
 * @param messages  - 对话历史
 * @param callbacks - 流式回调：onContent / onThinking / onDone / onError
 * @param signal    - 可选的 AbortSignal
 */
export async function streamMessage(
  config: LLMConfig,
  messages: Array<{ role: string; content: string }>,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const controller = new AbortController();
  const combinedSignal = signal
    ? composeAbortSignals(signal, controller.signal)
    : controller.signal;

  const timeoutId = setTimeout(() => controller.abort(), STREAM_TIMEOUT);

  try {
    const baseUrl = config.baseUrl.replace(/\/+$/, '');
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.name,
        messages,
        stream: true,
      }),
      signal: combinedSignal,
    });

    if (!response.ok) {
      let errorBody = '';
      try { errorBody = await response.text(); } catch { /* ignore */ }
      const detail = errorBody ? ` (${errorBody.slice(0, 200)})` : response.statusText ? ` (${response.statusText})` : '';
      callbacks.onError(`API 请求失败 (${response.status})${detail}`);
      return;
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;

        const data = trimmed.slice(6).trim();
        if (data === '[DONE]') {
          callbacks.onDone();
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta || {};

          // 标准内容
          if (delta.content) {
            callbacks.onContent(delta.content);
          }
          // 深度推理过程（DeepSeek R1、QwQ 等模型支持）
          if (delta.reasoning_content) {
            callbacks.onThinking?.(delta.reasoning_content);
          }
        } catch {
          // 跳过解析失败的 SSE 行
        }
      }
    }

    callbacks.onDone();
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      callbacks.onDone(); // 取消不算错误
      return;
    }
    callbacks.onError(err instanceof Error ? err.message : '未知网络错误');
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * 测试 LLM 连接是否可用
 *
 * 发送一条简单的测试消息，验证 API 密钥和网络连通性。
 *
 * @param config - 要测试的模型配置
 * @returns      - 包含成功状态和提示信息的对象
 */
export async function testConnection(
  config: LLMConfig
): Promise<{ success: boolean; message: string }> {
  try {
    const result = await sendMessage(config, [
      { id: 'test-ping', role: 'user' as const, content: 'Hi', timestamp: '' },
    ]);

    if (result.error) {
      return { success: false, message: result.error };
    }

    return { success: true, message: '连接成功（已收到模型回复）' };
  } catch {
    return { success: false, message: '连接测试失败：请求被取消' };
  }
}

// ===== 内部辅助 =====

/**
 * 组合两个 AbortSignal，任一信号触发 abort 都会导致组合信号 abort。
 * 这允许同时支持外部取消（用户切换模型时）和内部超时。
 */
function composeAbortSignals(
  s1: AbortSignal,
  s2: AbortSignal
): AbortSignal {
  // 如果其中一个已 abort，直接返回已 abort 的信号
  if (s1.aborted || s2.aborted) {
    const aborted = new AbortController();
    aborted.abort();
    return aborted.signal;
  }

  const composite = new AbortController();

  const onAbort = () => composite.abort();

  s1.addEventListener('abort', onAbort, { once: true });
  s2.addEventListener('abort', onAbort, { once: true });

  // 如果其中一个在创建后立即 abort，清理并返回
  if (composite.signal.aborted) {
    s1.removeEventListener('abort', onAbort);
    s2.removeEventListener('abort', onAbort);
  }

  return composite.signal;
}
