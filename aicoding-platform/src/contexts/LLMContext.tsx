import React, { createContext, useContext, useReducer, useEffect } from 'react';
import type { LLMConfig, LLMState, LLMContextValue } from '../types';

// ===== Action 类型 =====

type LLMAction =
  | { type: 'SET_CONFIGS'; payload: LLMConfig[] }
  | { type: 'SWITCH_MODEL'; payload: string }
  | { type: 'ADD_CONFIG'; payload: Omit<LLMConfig, 'id' | 'isActive'> }
  | { type: 'DELETE_CONFIG'; payload: string }
  | { type: 'UPDATE_CONFIG'; payload: { id: string; config: Omit<LLMConfig, 'id' | 'isActive'> } };

// ===== Reducer =====

const STORAGE_KEY = 'aicoding-llm-configs';

/** 从 localStorage 读取初始状态 */
function loadInitialState(): LLMState {
  try {
    const raw: string | null = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const configs: LLMConfig[] = JSON.parse(raw) as LLMConfig[];
      // 从 isActive 标记推断 activeId，若没有则自动激活第一个
      const activeId: string | null =
        configs.find((c) => c.isActive)?.id ??
        (configs.length > 0 ? configs[0].id : null);
      return { configs, activeId };
    }
  } catch {
    // 解析失败时返回空状态
  }
  return { configs: [], activeId: null };
}

function llmReducer(state: LLMState, action: LLMAction): LLMState {
  switch (action.type) {
    case 'SET_CONFIGS': {
      const activeId: string | null =
        action.payload.find((c) => c.isActive)?.id ??
        (action.payload.length > 0 ? action.payload[0].id : null);
      return { configs: action.payload, activeId };
    }

    case 'SWITCH_MODEL':
      return {
        ...state,
        activeId: action.payload,
        configs: state.configs.map((c) => ({
          ...c,
          isActive: c.id === action.payload,
        })),
      };

    case 'ADD_CONFIG': {
      const newConfig: LLMConfig = {
        ...action.payload,
        id: String(Date.now()),
        isActive: state.configs.length === 0, // 首个配置自动激活
      };
      return {
        configs: [...state.configs, newConfig],
        activeId: state.configs.length === 0 ? newConfig.id : state.activeId,
      };
    }

    case 'DELETE_CONFIG': {
      const filtered: LLMConfig[] = state.configs.filter(
        (c) => c.id !== action.payload
      );
      let nextActiveId: string | null = state.activeId;
      // 如果删除的是当前激活模型，自动激活第一个
      if (state.activeId === action.payload) {
        nextActiveId = filtered.length > 0 ? filtered[0].id : null;
      }
      // 同步 isActive 标记，确保 localStorage 持久化数据与 activeId 一致
      return {
        configs: filtered.map((c) => ({
          ...c,
          isActive: c.id === nextActiveId,
        })),
        activeId: nextActiveId,
      };
    }

    case 'UPDATE_CONFIG': {
      return {
        ...state,
        configs: state.configs.map((c) =>
          c.id === action.payload.id
            ? { ...c, ...action.payload.config }
            : c
        ),
      };
    }

    default:
      return state;
  }
}

// ===== Context =====

const LLMContext = createContext<LLMContextValue | null>(null);

// ===== Provider =====

export const LLMProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(llmReducer, undefined, loadInitialState);

  // 双向同步：state.configs 变更 → 写入 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.configs));
    } catch {
      // localStorage 不可用时静默失败
    }
  }, [state.configs]);

  // 派生值
  const activeConfig: LLMConfig | null =
    state.configs.find((c) => c.id === state.activeId) ?? null;
  const hasConfig: boolean = state.configs.length > 0;

  // 暴露的方法
  const addConfig = (config: Omit<LLMConfig, 'id' | 'isActive'>): void => {
    dispatch({ type: 'ADD_CONFIG', payload: config });
  };

  const deleteConfig = (id: string): void => {
    dispatch({ type: 'DELETE_CONFIG', payload: id });
  };

  const updateConfig = (id: string, config: Omit<LLMConfig, 'id' | 'isActive'>): void => {
    dispatch({ type: 'UPDATE_CONFIG', payload: { id, config } });
  };

  const setActive = (id: string): void => {
    dispatch({ type: 'SWITCH_MODEL', payload: id });
  };

  const setConfigs = (configs: LLMConfig[]): void => {
    dispatch({ type: 'SET_CONFIGS', payload: configs });
  };

  const value: LLMContextValue = {
    state,
    activeConfig,
    hasConfig,
    addConfig,
    updateConfig,
    deleteConfig,
    setActive,
    setConfigs,
  };

  return <LLMContext.Provider value={value}>{children}</LLMContext.Provider>;
};

// ===== Consumer Hook =====

/** 安全获取 LLMContext；若在 Provider 外调用会抛出明确错误 */
export function useLLMContext(): LLMContextValue {
  const ctx = useContext(LLMContext);
  if (ctx === null) {
    throw new Error('useLLMContext must be used within an <LLMProvider>');
  }
  return ctx;
}

export default LLMContext;
