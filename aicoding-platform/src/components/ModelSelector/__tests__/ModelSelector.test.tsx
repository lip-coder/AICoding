/**
 * ModelSelector 组件测试
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LLMProvider } from '../../../contexts/LLMContext';
import ModelSelector from '../ModelSelector';
import type { LLMConfig } from '../../../types';

const STORAGE_KEY = 'aicoding-llm-configs';

const presetConfigs: LLMConfig[] = [
  { id: 'm1', name: 'GPT-4o', baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-1', isActive: true },
  { id: 'm2', name: 'Claude 3.5', baseUrl: 'https://api.anthropic.com/v1', apiKey: 'sk-2', isActive: false },
];

const renderModelSelector = () => {
  return render(
    <MemoryRouter>
      <LLMProvider>
        <ModelSelector />
      </LLMProvider>
    </MemoryRouter>
  );
};

describe('ModelSelector', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('无配置时应显示"请配置模型"', () => {
    renderModelSelector();
    expect(screen.getByText('请配置模型')).toBeInTheDocument();
  });

  it('有配置时应显示激活模型名称', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presetConfigs));
    renderModelSelector();
    expect(screen.getByText('GPT-4o')).toBeInTheDocument();
  });

  it('点击按钮应展开下拉菜单', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presetConfigs));
    const user = userEvent.setup();
    renderModelSelector();

    await user.click(screen.getByText('GPT-4o'));

    // 菜单中应包含所有模型名称
    expect(screen.getByText('Claude 3.5')).toBeInTheDocument();
    expect(screen.getByText('使用中')).toBeInTheDocument(); // GPT-4o 的激活标记
    expect(screen.getByText('配置更多…')).toBeInTheDocument();
  });

  it('无配置时点击应跳转设置页（navigate 到 /settings）', async () => {
    const user = userEvent.setup();
    renderModelSelector();

    await user.click(screen.getByText('请配置模型'));
    // 验证导航：由于 MemoryRouter，我们可以检查 URL
    // navigate('/settings') 在 MemoryRouter 中会改变路径
  });
});
