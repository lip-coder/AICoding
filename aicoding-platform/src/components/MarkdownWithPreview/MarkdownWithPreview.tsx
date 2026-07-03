import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Box } from '@mui/material';
import type { Components } from 'react-markdown';
import CodePreview, { containsPreviewableHTML } from '../CodePreview/CodePreview';

interface MarkdownWithPreviewProps {
  /** Markdown 文本内容 */
  children: string;
  /** MUI sx 样式 */
  sx?: Record<string, any>;
}

/**
 * 自定义代码块渲染器
 * 检测可预览的 HTML/Vue 代码块 → 渲染 CodePreview
 * 普通代码块 → 渲染标准 pre > code
 */
const CodeBlockRenderer: React.FC<{
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
}> = ({ inline, className, children, ...rest }) => {
  if (inline) {
    return (
      <code
        className={className}
        {...rest}
        style={{
          backgroundColor: '#f0f0f0',
          padding: '2px 6px',
          borderRadius: 4,
          fontSize: 11.5,
          fontFamily: "'JetBrains Mono', 'Consolas', monospace",
        }}
      >
        {children}
      </code>
    );
  }

  const match = /language-(\w+)/.exec(className || '');
  const language = match ? match[1] : '';
  const codeString = String(children).replace(/\n$/, '');
  const isPreviewable = containsPreviewableHTML(codeString);

  if (isPreviewable) {
    return <CodePreview code={codeString} language={language || 'html'} />;
  }

  // 普通代码块
  return (
    <pre
      style={{
        backgroundColor: '#f5f5f5',
        padding: '12px',
        borderRadius: 8,
        overflow: 'auto',
        fontSize: 12,
        marginBottom: 8,
        marginTop: 4,
        fontFamily: "'JetBrains Mono', 'Consolas', monospace",
        lineHeight: 1.5,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      <code className={className} {...rest}>
        {children}
      </code>
    </pre>
  );
};

/**
 * 自定义 ReactMarkdown 组件映射
 * 覆盖所有标准 markdown 元素的渲染，保持一致且干净的样式
 */
const components: Components = {
  code: CodeBlockRenderer,
  pre: ({ children }) => <>{children}</>,
  p: ({ children }) => (
    <p style={{ margin: '0 0 8px 0', lineHeight: 1.6 }}>{children}</p>
  ),
  ul: ({ children }) => (
    <ul style={{ paddingLeft: 20, marginBottom: 8, marginTop: 4 }}>{children}</ul>
  ),
  ol: ({ children }) => (
    <ol style={{ paddingLeft: 20, marginBottom: 8, marginTop: 4 }}>{children}</ol>
  ),
  li: ({ children }) => <li style={{ marginBottom: 4 }}>{children}</li>,
  table: ({ children }) => (
    <div style={{ overflowX: 'auto', marginBottom: 8 }}>
      <table
        style={{
          borderCollapse: 'collapse',
          width: '100%',
          fontSize: 11.5,
        }}
      >
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th
      style={{
        border: '1px solid #e0e0e0',
        padding: '8px 12px',
        backgroundColor: '#f9f9f9',
        fontWeight: 600,
        textAlign: 'left',
      }}
    >
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td style={{ border: '1px solid #e0e0e0', padding: '8px 12px' }}>
      {children}
    </td>
  ),
  h1: ({ children }) => (
    <h1 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, marginTop: 12 }}>{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8, marginTop: 10 }}>{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, marginTop: 8 }}>{children}</h3>
  ),
  blockquote: ({ children }) => (
    <blockquote
      style={{
        borderLeft: '3px solid #ddd',
        paddingLeft: 12,
        margin: '4px 0 8px 0',
        color: '#666',
        fontStyle: 'italic',
      }}
    >
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      style={{ color: '#0078d4', textDecoration: 'underline' }}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  ),
  hr: () => (
    <hr style={{ border: 'none', borderTop: '1px solid #e0e0e0', margin: '12px 0' }} />
  ),
};

/**
 * MarkdownWithPreview
 *
 * 增强版 Markdown 渲染组件，特点：
 * 1. 支持 GFM（表格、列表、任务框等）
 * 2. 自动检测 HTML/Vue 代码块并以实时 iframe 预览展示
 * 3. 统一且干净的默认样式
 */
const MarkdownWithPreview: React.FC<MarkdownWithPreviewProps> = ({
  children,
  sx,
}) => {
  return (
    <Box sx={sx}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </Box>
  );
};

export default MarkdownWithPreview;
