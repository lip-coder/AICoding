/**
 * AIChat 组件测试
 *
 * 验证：
 * - 受控模式 props 正确传递
 * - 消息渲染
 * - 输入发送行为
 * - 空状态显示
 * - 模型下拉菜单和配置弹窗
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import AIChat from '../AIChat';
import { LLMProvider } from '../../../contexts/LLMContext';
import type { ChatMessage, LLMConfig } from '../../../types';

const mockModel: LLMConfig = {
  id: 'm1',
  name: 'GPT-4o',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: 'sk-test',
  isActive: true,
};

const makeMessage = (
  overrides: Partial<ChatMessage> = {}
): ChatMessage => ({
  id: overrides.id ?? 'msg-1',
  role: overrides.role ?? 'user',
  content: overrides.content ?? 'Hello',
  timestamp: overrides.timestamp ?? '12:00',
});

/**
 * Helper: 渲染 AIChat 并自动包裹 LLMProvider
 */
const renderWithProvider = (ui: React.ReactElement) =>
  render(<LLMProvider>{ui}</LLMProvider>);

describe('AIChat', () => {
  // --- 空状态 ---
  it('无消息时应显示引导文案', () => {
    const onSend = vi.fn();

    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={onSend}
        selectedModel={mockModel}
      />
    );

    expect(screen.getByText('输入消息开始 AI 对话')).toBeInTheDocument();
  });

  // --- 消息渲染 ---
  it('应渲染用户消息和 AI 回复', () => {
    const messages: ChatMessage[] = [
      makeMessage({ id: '1', role: 'user', content: 'Hi' }),
      makeMessage({
        id: '2',
        role: 'assistant',
        content: 'Hello! How can I help?',
      }),
    ];

    renderWithProvider(
      <AIChat
        messages={messages}
        onSend={vi.fn()}
        selectedModel={mockModel}
      />
    );

    expect(screen.getByText('Hi')).toBeInTheDocument();
    expect(screen.getByText('Hello! How can I help?')).toBeInTheDocument();
  });

  // --- 发送消息 ---
  it('点击发送按钮应调用 onSend 并清空输入', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();

    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={onSend}
        selectedModel={mockModel}
      />
    );

    const input = screen.getByRole('textbox');
    await user.type(input, 'Test message');
    expect(input).toHaveValue('Test message');

    // Find the send button (last icon button, enabled when input has text)
    const allButtons = screen.getAllByRole('button');
    const sendButton = allButtons[allButtons.length - 1];
    await user.click(sendButton);

    expect(onSend).toHaveBeenCalledWith('Test message');
    expect(input).toHaveValue('');
  });

  // --- Enter 键发送 ---
  it('按 Enter 键应发送消息', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();

    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={onSend}
        selectedModel={mockModel}
      />
    );

    const input = screen.getByRole('textbox');
    await user.type(input, 'Quick message{Enter}');

    expect(onSend).toHaveBeenCalledWith('Quick message');
  });

  // --- 空输入不发送 ---
  it('空消息不应触发发送', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();

    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={onSend}
        selectedModel={mockModel}
      />
    );

    const allButtons = screen.getAllByRole('button');
    const sendBtn = allButtons[allButtons.length - 1];
    // 空输入时发送按钮应为 disabled
    expect(sendBtn).toBeDisabled();

    const input = screen.getByRole('textbox');
    await user.type(input, '   ');

    // 仅空白字符输入后，按钮仍应 disabled
    expect(sendBtn).toBeDisabled();
    expect(onSend).not.toHaveBeenCalled();
  });

  // --- placeholder ---
  it('应使用自定义 placeholder', () => {
    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={vi.fn()}
        selectedModel={mockModel}
        placeholder="向 GPT-4o 发送消息"
      />
    );

    expect(
      screen.getByPlaceholderText('向 GPT-4o 发送消息')
    ).toBeInTheDocument();
  });

  it('无 placeholder 时应使用默认值', () => {
    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={vi.fn()}
        selectedModel={mockModel}
      />
    );

    expect(
      screen.getByPlaceholderText('输入消息，Enter 发送，Shift+Enter 换行，/使用技能，@添加上下文，支持图片粘贴')
    ).toBeInTheDocument();
  });

  // --- selectedModel 为 null ---
  it('selectedModel 为 null 时应正常渲染', () => {
    renderWithProvider(
      <AIChat
        messages={[]}
        onSend={vi.fn()}
        selectedModel={null}
      />
    );

    expect(screen.getByText('输入消息开始 AI 对话')).toBeInTheDocument();
  });
});
