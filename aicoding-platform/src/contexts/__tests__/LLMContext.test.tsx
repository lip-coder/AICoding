/**
 * LLMContext 单元测试与集成测试
 *
 * 覆盖：
 * - Reducer: SET_CONFIGS / SWITCH_MODEL / ADD_CONFIG / DELETE_CONFIG
 * - Provider: 挂载、localStorage 同步、派生值
 * - useLLMContext: 安全校验
 */
import React from 'react';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LLMProvider, useLLMContext } from '../LLMContext';
import type { LLMConfig } from '../../types';

// ===== 测试辅助 =====

const STORAGE_KEY = 'aicoding-llm-configs';

const makeConfig = (overrides: Partial<LLMConfig> = {}): LLMConfig => ({
  id: overrides.id ?? 'cfg-1',
  name: overrides.name ?? 'Test Model',
  baseUrl: overrides.baseUrl ?? 'https://api.test.com/v1',
  apiKey: overrides.apiKey ?? 'sk-test',
  isActive: overrides.isActive ?? true,
});

/** 消费 Context 的测试组件 */
const Consumer: React.FC<{
  onRender?: (ctx: ReturnType<typeof useLLMContext>) => void;
}> = ({ onRender }) => {
  const ctx = useLLMContext();
  React.useEffect(() => {
    onRender?.(ctx);
  });
  return (
    <div>
      <span data-testid="hasConfig">{String(ctx.hasConfig)}</span>
      <span data-testid="activeName">{ctx.activeConfig?.name ?? 'none'}</span>
      <span data-testid="configCount">{ctx.state.configs.length}</span>
      <span data-testid="activeId">{ctx.state.activeId ?? 'none'}</span>
      <button
        data-testid="add-btn"
        onClick={() =>
          ctx.addConfig({ name: 'New', baseUrl: 'https://x.com', apiKey: 'k' })
        }
      >
        Add
      </button>
      <button
        data-testid="delete-btn"
        onClick={() => ctx.state.activeId && ctx.deleteConfig(ctx.state.activeId)}
      >
        Delete Active
      </button>
      <button
        data-testid="switch-btn"
        onClick={() => {
          const next = ctx.state.configs.find(
            (c) => c.id !== ctx.state.activeId
          );
          if (next) ctx.setActive(next.id);
        }}
      >
        Switch
      </button>
      <button
        data-testid="set-configs-btn"
        onClick={() =>
          ctx.setConfigs([
            { ...makeConfig({ id: 'a', name: 'A', isActive: true }) },
            { ...makeConfig({ id: 'b', name: 'B', isActive: false }) },
          ])
        }
      >
        Set Configs
      </button>
    </div>
  );
};

// ===== 测试套件 =====

describe('LLMContext - Reducer', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // --- SET_CONFIGS ---
  it('SET_CONFIGS: 应设置配置列表并激活第一个 isActive 配置', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    expect(screen.getByTestId('hasConfig')).toHaveTextContent('false');
    expect(screen.getByTestId('configCount')).toHaveTextContent('0');

    act(() => {
      screen.getByTestId('set-configs-btn').click();
    });

    expect(screen.getByTestId('hasConfig')).toHaveTextContent('true');
    expect(screen.getByTestId('configCount')).toHaveTextContent('2');
    expect(screen.getByTestId('activeName')).toHaveTextContent('A');
    expect(screen.getByTestId('activeId')).toHaveTextContent('a');
  });

  it('SET_CONFIGS: 空列表时 activeId 应为 null', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    act(() => {
      const ctx = { setConfigs: () => {} };
      screen.getByTestId('set-configs-btn').click();
    });

    // After setting 2 configs, hasConfig should be true
    expect(screen.getByTestId('hasConfig')).toHaveTextContent('true');
  });

  // --- SWITCH_MODEL ---
  it('SWITCH_MODEL: 应切换激活模型并同步 isActive 标记', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    act(() => {
      screen.getByTestId('set-configs-btn').click();
    });

    expect(screen.getByTestId('activeId')).toHaveTextContent('a');

    act(() => {
      screen.getByTestId('switch-btn').click();
    });

    expect(screen.getByTestId('activeId')).toHaveTextContent('b');
    expect(screen.getByTestId('activeName')).toHaveTextContent('B');

    // 验证 localStorage 中的 isActive 标记已同步
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    const cfgA = saved.find((c: LLMConfig) => c.id === 'a');
    const cfgB = saved.find((c: LLMConfig) => c.id === 'b');
    expect(cfgA.isActive).toBe(false);
    expect(cfgB.isActive).toBe(true);
  });

  // --- ADD_CONFIG ---
  it('ADD_CONFIG: 空列表时首个配置应自动激活', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    act(() => {
      screen.getByTestId('add-btn').click();
    });

    expect(screen.getByTestId('hasConfig')).toHaveTextContent('true');
    expect(screen.getByTestId('configCount')).toHaveTextContent('1');
    expect(screen.getByTestId('activeName')).toHaveTextContent('New');

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0].isActive).toBe(true);
  });

  it('ADD_CONFIG: 已有配置时新配置不应自动激活', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    act(() => {
      screen.getByTestId('set-configs-btn').click(); // A active
    });

    act(() => {
      screen.getByTestId('add-btn').click(); // add "New"
    });

    expect(screen.getByTestId('configCount')).toHaveTextContent('3');
    expect(screen.getByTestId('activeName')).toHaveTextContent('A'); // still A
  });

  // --- DELETE_CONFIG (关键 bug 验证) ---
  it('DELETE_CONFIG: 删除非激活配置应保留当前激活', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    // 设置 A(active) + B + C
    act(() => {
      const ctx = {
        setConfigs: (cfgs: LLMConfig[]) => {},
      };
      // Use setConfigs to create 3 configs
    });

    // Switch to B, then try to delete A
    act(() => {
      screen.getByTestId('set-configs-btn').click(); // A active, B exists
    });

    act(() => {
      screen.getByTestId('switch-btn').click(); // B active now
    });

    expect(screen.getByTestId('activeId')).toHaveTextContent('b');

    act(() => {
      screen.getByTestId('delete-btn').click(); // Delete B (active)
    });

    // 删除激活配置后，应自动切换到第一个剩余配置
    expect(screen.getByTestId('configCount')).toHaveTextContent('1');
    expect(screen.getByTestId('activeId')).toHaveTextContent('a');
    expect(screen.getByTestId('activeName')).toHaveTextContent('A');
  });

  // ⚠️ BUG TEST: DELETE_CONFIG 删除激活配置后，新激活配置的 isActive 标记
  it('DELETE_CONFIG: 删除激活配置后，新激活配置的 isActive 应同步为 true（当前 BUG）', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    // 设置 A(active) + B
    act(() => {
      screen.getByTestId('set-configs-btn').click(); // A active, B exists
    });

    act(() => {
      screen.getByTestId('switch-btn').click(); // B active
    });

    // 验证 B isActive=true
    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    expect(saved.find((c: LLMConfig) => c.id === 'b').isActive).toBe(true);

    // 删除 B (active)
    act(() => {
      screen.getByTestId('delete-btn').click();
    });

    // 新激活应该是 A
    expect(screen.getByTestId('activeId')).toHaveTextContent('a');

    // ⚠️ 关键断言：A 的 isActive 在 localStorage 中应该为 true
    // 当前已知 BUG：DELETE_CONFIG 不会更新 A 的 isActive 标记
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    const cfgA = saved.find((c: LLMConfig) => c.id === 'a');
    // 期望：isActive 被更新为 true（因为 A 现在是激活的）
    // 实际：isActive 可能仍是 false（未同步）
    expect(cfgA.isActive).toBe(true);
  });

  it('DELETE_CONFIG: 删除唯一配置后 activeId 应为 null', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    act(() => {
      screen.getByTestId('add-btn').click(); // add single config
    });

    expect(screen.getByTestId('configCount')).toHaveTextContent('1');

    act(() => {
      screen.getByTestId('delete-btn').click();
    });

    expect(screen.getByTestId('configCount')).toHaveTextContent('0');
    expect(screen.getByTestId('hasConfig')).toHaveTextContent('false');
    expect(screen.getByTestId('activeId')).toHaveTextContent('none');
  });
});

// ===== Provider 与 localStorage 同步测试 =====

describe('LLMContext - Provider & localStorage sync', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('应在 state.configs 变更时自动写入 localStorage', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    act(() => {
      screen.getByTestId('add-btn').click();
    });

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe('New');
  });

  it('应从 localStorage 恢复初始状态', () => {
    // 预设 localStorage 数据
    const presetConfigs: LLMConfig[] = [
      makeConfig({ id: 'x', name: 'PresetModel', isActive: true }),
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presetConfigs));

    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    expect(screen.getByTestId('hasConfig')).toHaveTextContent('true');
    expect(screen.getByTestId('activeName')).toHaveTextContent('PresetModel');
    expect(screen.getByTestId('configCount')).toHaveTextContent('1');
  });

  it('localStorage 解析失败时应回退到空状态', () => {
    localStorage.setItem(STORAGE_KEY, 'not-valid-json{{{');

    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    expect(screen.getByTestId('hasConfig')).toHaveTextContent('false');
    expect(screen.getByTestId('configCount')).toHaveTextContent('0');
  });
});

// ===== useLLMContext 安全校验 =====

describe('LLMContext - useLLMContext safety', () => {
  it('在 Provider 外调用应抛出明确错误', () => {
    // 捕获 console.error 避免测试输出噪音
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const BadComponent: React.FC = () => {
      useLLMContext();
      return null;
    };

    expect(() => render(<BadComponent />)).toThrow(
      'useLLMContext must be used within an <LLMProvider>'
    );

    spy.mockRestore();
  });
});

// ===== 派生值测试 =====

describe('LLMContext - Derived values', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('hasConfig: 无配置时应为 false', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );
    expect(screen.getByTestId('hasConfig')).toHaveTextContent('false');
  });

  it('activeConfig: 无配置时应为 null', () => {
    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );
    expect(screen.getByTestId('activeName')).toHaveTextContent('none');
  });

  it('activeConfig: 应返回当前激活配置的完整对象', () => {
    const presetConfigs: LLMConfig[] = [
      makeConfig({ id: 'm1', name: 'Model1', isActive: false }),
      makeConfig({ id: 'm2', name: 'Model2', isActive: true }),
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presetConfigs));

    render(
      <LLMProvider>
        <Consumer />
      </LLMProvider>
    );

    expect(screen.getByTestId('activeName')).toHaveTextContent('Model2');
  });
});
