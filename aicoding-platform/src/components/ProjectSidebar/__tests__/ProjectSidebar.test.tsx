/**
 * ProjectSidebar 组件测试
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import ProjectSidebar from '../ProjectSidebar';
import type { Project } from '../../../types';

const mockProjects: Project[] = [
  {
    id: '1',
    name: '电商平台',
    techStack: ['Go', 'Gin'],
    lastModified: '2025-01-15',
    description: '电商后端',
  },
  {
    id: '2',
    name: '管理后台',
    techStack: ['React', 'TypeScript'],
    lastModified: '2025-01-14',
    description: '前端管理',
  },
];

describe('ProjectSidebar', () => {
  it('展开态应显示项目列表', () => {
    render(
      <ProjectSidebar
        projects={mockProjects}
        collapsed={false}
        onToggle={vi.fn()}
        onSelectProject={vi.fn()}
        onNewProject={vi.fn()}
      />
    );

    expect(screen.getByText('电商平台')).toBeInTheDocument();
    expect(screen.getByText('管理后台')).toBeInTheDocument();
    expect(screen.getByText('Go · Gin')).toBeInTheDocument();
    expect(screen.getByText('新建项目')).toBeInTheDocument();
  });

  it('折叠态应隐藏项目名称，仅显示首字母 Chip', () => {
    render(
      <ProjectSidebar
        projects={mockProjects}
        collapsed={true}
        onToggle={vi.fn()}
        onSelectProject={vi.fn()}
        onNewProject={vi.fn()}
      />
    );

    // 项目名称不应可见
    expect(screen.queryByText('电商平台')).not.toBeInTheDocument();

    // 新建按钮仍然存在（作为 IconButton）
    // 折叠态显示 "暂无项目" 的文字不应出现（因为有项目）
    expect(screen.queryByText('暂无项目')).not.toBeInTheDocument();
  });

  it('无项目时应显示空状态', () => {
    render(
      <ProjectSidebar
        projects={[]}
        collapsed={false}
        onToggle={vi.fn()}
        onSelectProject={vi.fn()}
        onNewProject={vi.fn()}
      />
    );

    expect(screen.getByText('暂无项目')).toBeInTheDocument();
  });

  it('点击折叠按钮应调用 onToggle', async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();

    render(
      <ProjectSidebar
        projects={mockProjects}
        collapsed={false}
        onToggle={onToggle}
        onSelectProject={vi.fn()}
        onNewProject={vi.fn()}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: '' }); // CollapseIcon button
    await user.click(toggleBtn);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('点击项目应调用 onSelectProject', async () => {
    const onSelectProject = vi.fn();
    const user = userEvent.setup();

    render(
      <ProjectSidebar
        projects={mockProjects}
        collapsed={false}
        onToggle={vi.fn()}
        onSelectProject={onSelectProject}
        onNewProject={vi.fn()}
      />
    );

    await user.click(screen.getByText('电商平台'));
    expect(onSelectProject).toHaveBeenCalledWith('1');
  });

  it('点击新建按钮应调用 onNewProject', async () => {
    const onNewProject = vi.fn();
    const user = userEvent.setup();

    render(
      <ProjectSidebar
        projects={mockProjects}
        collapsed={false}
        onToggle={vi.fn()}
        onSelectProject={vi.fn()}
        onNewProject={onNewProject}
      />
    );

    await user.click(screen.getByText('新建项目'));
    expect(onNewProject).toHaveBeenCalledTimes(1);
  });
});
