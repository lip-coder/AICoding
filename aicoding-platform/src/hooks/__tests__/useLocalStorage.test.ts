/**
 * useLocalStorage hook 单元测试
 */
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import useLocalStorage from '../useLocalStorage';

const TEST_KEY = 'test-ls-key';

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('应返回初始值当 localStorage 为空', () => {
    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, 'default')
    );

    expect(result.current[0]).toBe('default');
  });

  it('应从 localStorage 读取已存值', () => {
    localStorage.setItem(TEST_KEY, JSON.stringify('stored-value'));

    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, 'default')
    );

    expect(result.current[0]).toBe('stored-value');
  });

  it('应通过 setter 更新值并持久化', () => {
    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, 'initial')
    );

    act(() => {
      result.current[1]('updated');
    });

    expect(result.current[0]).toBe('updated');
    expect(JSON.parse(localStorage.getItem(TEST_KEY)!)).toBe('updated');
  });

  it('应支持函数式更新', () => {
    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, 0)
    );

    act(() => {
      result.current[1]((prev) => prev + 1);
    });

    expect(result.current[0]).toBe(1);

    act(() => {
      result.current[1]((prev) => prev + 5);
    });

    expect(result.current[0]).toBe(6);
  });

  it('应处理复杂对象类型', () => {
    const initial = { count: 0, name: 'test' };
    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, initial)
    );

    act(() => {
      result.current[1]({ count: 5, name: 'updated' });
    });

    expect(result.current[0]).toEqual({ count: 5, name: 'updated' });
    expect(JSON.parse(localStorage.getItem(TEST_KEY)!)).toEqual({
      count: 5,
      name: 'updated',
    });
  });

  it('localStorage 解析失败时应回退到初始值', () => {
    localStorage.setItem(TEST_KEY, 'invalid-json{{{');

    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, 'fallback')
    );

    expect(result.current[0]).toBe('fallback');
  });

  it('应支持 boolean 类型', () => {
    const { result } = renderHook(() =>
      useLocalStorage(TEST_KEY, false)
    );

    expect(result.current[0]).toBe(false);

    act(() => {
      result.current[1](true);
    });

    expect(result.current[0]).toBe(true);
    expect(JSON.parse(localStorage.getItem(TEST_KEY)!)).toBe(true);
  });
});
