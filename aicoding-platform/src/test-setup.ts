import '@testing-library/jest-dom';
import { vi } from 'vitest';

// jsdom 未实现 scrollIntoView，mock 以支持依赖该 API 的组件测试
Element.prototype.scrollIntoView = vi.fn();
