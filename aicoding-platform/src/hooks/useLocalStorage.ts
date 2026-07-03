import { useState, useEffect } from 'react';

/**
 * 泛型 localStorage 持久化 hook
 * 支持直接传值和函数式更新（与 useState 风格一致）
 *
 * @param key - localStorage 存储键名
 * @param initialValue - 初始默认值
 * @returns [storedValue, setValue] 元组
 */
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item: string | null = localStorage.getItem(key);
      return item !== null ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // localStorage 不可用时静默失败
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}

export default useLocalStorage;
