/**
 * 类型结构验证测试
 *
 * 验证关键接口的 shape 一致性，确保组件间传递的类型契约不被破坏。
 */
import { describe, it, expect } from 'vitest';
import type {
  LLMConfig,
  ChatMessage,
  Project,
  ChatSession,
  LLMState,
  LLMContextValue,
} from '../index';

describe('Type Contracts', () => {
  it('LLMConfig 必须包含 id, name, baseUrl, apiKey, isActive', () => {
    const cfg: LLMConfig = {
      id: '1',
      name: 'Test',
      baseUrl: 'https://api.test.com',
      apiKey: 'sk-xxx',
      isActive: true,
    };
    expect(cfg.id).toBeDefined();
    expect(cfg.name).toBeDefined();
    expect(cfg.baseUrl).toBeDefined();
    expect(cfg.apiKey).toBeDefined();
    expect(cfg.isActive).toBeDefined();
  });

  it('ChatMessage 必须包含 id, role, content, timestamp', () => {
    const msg: ChatMessage = {
      id: 'm1',
      role: 'user',
      content: 'Hello',
      timestamp: '12:00',
    };
    expect(msg.id).toBeDefined();
    expect(msg.role).toMatch(/^(user|assistant)$/);
    expect(msg.content).toBeDefined();
    expect(msg.timestamp).toBeDefined();
  });

  it('Project 必须包含 id, name, techStack, lastModified, description', () => {
    const proj: Project = {
      id: 'p1',
      name: 'Test Project',
      techStack: ['React', 'TypeScript'],
      lastModified: '2025-01-01',
      description: 'A test project',
    };
    expect(proj.id).toBeDefined();
    expect(Array.isArray(proj.techStack)).toBe(true);
  });

  it('ChatSession 必须包含 sessionId, messages, updatedAt', () => {
    const session: ChatSession = {
      sessionId: 's1',
      messages: [],
      updatedAt: Date.now(),
    };
    expect(session.sessionId).toBeDefined();
    expect(Array.isArray(session.messages)).toBe(true);
    expect(typeof session.updatedAt).toBe('number');
  });

  it('LLMState 必须包含 configs 数组和 activeId', () => {
    const state: LLMState = {
      configs: [],
      activeId: null,
    };
    expect(Array.isArray(state.configs)).toBe(true);
    expect(state.activeId).toBeNull();
  });

  it('LLMContextValue 必须包含所有约定的方法和属性', () => {
    const value: LLMContextValue = {
      state: { configs: [], activeId: null },
      activeConfig: null,
      hasConfig: false,
      addConfig: () => {},
      deleteConfig: () => {},
      setActive: () => {},
      setConfigs: () => {},
    };
    expect(typeof value.addConfig).toBe('function');
    expect(typeof value.deleteConfig).toBe('function');
    expect(typeof value.setActive).toBe('function');
    expect(typeof value.setConfigs).toBe('function');
    expect(value.hasConfig).toBe(false);
  });

  it('addConfig 参数不应要求 id 和 isActive', () => {
    // 仅验证 TypeScript 编译时类型，运行时通过 LLMContext 验证
    const param: Omit<LLMConfig, 'id' | 'isActive'> = {
      name: 'NewModel',
      baseUrl: 'https://x.com',
      apiKey: 'sk',
    };
    expect(param.id).toBeUndefined();
    expect((param as any).isActive).toBeUndefined();
  });
});
