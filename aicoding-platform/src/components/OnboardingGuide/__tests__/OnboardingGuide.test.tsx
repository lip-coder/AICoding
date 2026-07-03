/**
 * OnboardingGuide 组件测试
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import OnboardingGuide from '../OnboardingGuide';

describe('OnboardingGuide', () => {
  it('应显示引导标题和描述', () => {
    render(<OnboardingGuide onGoToSettings={vi.fn()} />);

    expect(screen.getByText('开始 AI 对话')).toBeInTheDocument();
    expect(
      screen.getByText(/尚未配置 AI 模型/)
    ).toBeInTheDocument();
  });

  it('应渲染配置按钮', () => {
    render(<OnboardingGuide onGoToSettings={vi.fn()} />);

    expect(screen.getByRole('button', { name: /配置 AI 模型/ })).toBeInTheDocument();
  });

  it('点击按钮应调用 onGoToSettings 回调', async () => {
    const onGoToSettings = vi.fn();
    const user = userEvent.setup();

    render(<OnboardingGuide onGoToSettings={onGoToSettings} />);

    await user.click(screen.getByRole('button', { name: /配置 AI 模型/ }));
    expect(onGoToSettings).toHaveBeenCalledTimes(1);
  });
});
