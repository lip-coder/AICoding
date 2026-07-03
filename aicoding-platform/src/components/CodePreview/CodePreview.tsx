import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Paper,
  Button,
  IconButton,
  Tab,
  Tabs,
  Chip,
  Tooltip,
  Dialog,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import {
  Code as CodeIcon,
  ContentCopy as CopyIcon,
  OpenInFull as FullscreenIcon,
  PlayArrow as PlayIcon,
  Check as CheckIcon,
} from '@mui/icons-material';

export interface CodePreviewProps {
  /** 原始代码字符串 */
  code: string;
  /** 语言标识：html | vue | react | javascript */
  language?: string;
  /** 最大预览高度 */
  maxHeight?: number;
}

/**
 * 判断一段代码是否包含可预览的 HTML 内容
 */
function containsPreviewableHTML(code: string): boolean {
  const trimmed = code.trim();
  // 检测 HTML 标签
  if (/<html[\s>]/i.test(trimmed)) return true;
  if (/<div[\s>]/i.test(trimmed) && /<\s*\/div>/i.test(trimmed)) return true;
  if (/<span[\s>]/i.test(trimmed) && /<\s*\/span>/i.test(trimmed)) return true;
  if (/<button[\s>]/i.test(trimmed) && /<\s*\/button>/i.test(trimmed)) return true;
  if (/<form[\s>]/i.test(trimmed) && /<\s*\/form>/i.test(trimmed)) return true;
  if (/<table[\s>]/i.test(trimmed) && /<\s*\/table>/i.test(trimmed)) return true;
  if (/<ul[\s>]/i.test(trimmed) && /<\s*\/ul>/i.test(trimmed)) return true;
  if (/<ol[\s>]/i.test(trimmed) && /<\s*\/ol>/i.test(trimmed)) return true;
  // Vue SFC 检测
  if (/<template[\s>]/i.test(trimmed)) return true;
  if (/<script\s+setup/i.test(trimmed)) return true;
  if (/<script[\s>]/i.test(trimmed) && /<\s*\/script>/i.test(trimmed)) return true;
  return false;
}

/**
 * 将 Vue SFC 或 JSX 代码转换为浏览器可执行的 HTML
 */
function transformCodeToHTML(code: string, language?: string): string {
  let processed = code.trim();

  // 处理 Vue SFC - 提取 template 部分
  if (language === 'vue' || /<template[\s>]/i.test(processed)) {
    // 尝试提取 <template> 内容
    const templateMatch = processed.match(/<template[^>]*>([\s\S]*?)<\/template>/i);
    if (templateMatch) {
      processed = templateMatch[1].trim();
    }
  }

  // 如果是纯 HTML 片段（没有完整的 DOCTYPE/html/body），包装成完整 HTML
  if (!/<html[\s>]/i.test(processed)) {
    // 检测是否包含内联 CSS
    const hasStyle = /<style[\s>]/i.test(processed);
    const styleContent = /<style[^>]*>([\s\S]*?)<\/style>/i.exec(processed)?.[1] || '';
    const bodyContent = processed.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').trim();

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  ${styleContent}
  /* 默认基础样式 */
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    padding: 16px;
    background: #fff;
    color: #333;
  }
</style>
</head>
<body>
${bodyContent}
</body>
</html>`;
  }

  return processed;
}

/**
 * 复制代码到剪贴板
 */
function copyToClipboard(text: string): boolean {
  try {
    navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  }
}

const CodePreview: React.FC<CodePreviewProps> = ({
  code,
  language = 'html',
  maxHeight = 400,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [copied, setCopied] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);

  const htmlCode = transformCodeToHTML(code, language);

  // 渲染 iframe 预览
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument;
    if (!doc) return;

    doc.open();
    doc.write(htmlCode);
    doc.close();

    setReady(false);
    const timer = setTimeout(() => setReady(true), 100);
    return () => clearTimeout(timer);
  }, [htmlCode]);

  const handleCopy = useCallback(() => {
    copyToClipboard(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  const handleTabChange = (_: React.SyntheticEvent, newValue: 'preview' | 'code') => {
    setActiveTab(newValue);
  };

  // 检测语言标签
  const langLabel = language.toUpperCase();

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          border: '1px solid rgba(255,0,255,0.15)',
          borderRadius: 2,
          overflow: 'hidden',
          mb: 1,
          bgcolor: '#12121a',
        }}
      >
        {/* 工具栏 */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 1.5,
            py: 0.75,
            bgcolor: 'rgba(18,18,26,0.95)',
            borderBottom: '1px solid rgba(255,0,255,0.1)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              icon={<CodeIcon sx={{ fontSize: 14 }} />}
              label={langLabel}
              size="small"
              sx={{
                height: 20,
                fontSize: 10,
                bgcolor: '#e8eaf6',
                color: '#3f51b5',
                fontWeight: 600,
                '& .MuiChip-icon': { color: '#3f51b5' },
              }}
            />
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              sx={{
                minHeight: 24,
                '& .MuiTab-root': {
                  fontSize: 11,
                  minHeight: 24,
                  px: 1.5,
                  textTransform: 'none',
                },
                '& .Mui-selected': { color: '#0078d4' },
              }}
            >
              <Tab
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <PlayIcon sx={{ fontSize: 12 }} />
                    预览
                  </Box>
                }
                value="preview"
              />
              <Tab
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <CodeIcon sx={{ fontSize: 12 }} />
                    代码
                  </Box>
                }
                value="code"
              />
            </Tabs>
          </Box>

          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title="复制代码">
              <IconButton
                size="small"
                onClick={handleCopy}
                sx={{ width: 28, height: 28 }}
              >
                {copied ? <CheckIcon sx={{ fontSize: 16, color: '#4caf50' }} /> : <CopyIcon sx={{ fontSize: 16 }} />}
              </IconButton>
            </Tooltip>
            <Tooltip title="全屏预览">
              <IconButton
                size="small"
                onClick={() => setFullscreenOpen(true)}
                sx={{ width: 28, height: 28 }}
              >
                <FullscreenIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Tab 内容 */}
        {activeTab === 'preview' ? (
          <Box
            sx={{
              position: 'relative',
              height: maxHeight,
              bgcolor: '#fff',
              overflow: 'hidden',
            }}
          >
            {!ready && (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: '#fafafa',
                  zIndex: 1,
                }}
              >
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    border: '3px solid #e0e0e0',
                    borderTop: '3px solid #0078d4',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }}
                />
              </Box>
            )}
            <iframe
              ref={iframeRef}
              title="code-preview"
              srcDoc={htmlCode}
              sandbox="allow-scripts allow-same-origin"
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                display: ready ? 'block' : 'none',
              }}
            />
          </Box>
        ) : (
          <Box
            sx={{
              maxHeight,
              overflow: 'auto',
              bgcolor: '#fafafa',
              p: 1.5,
            }}
          >
            <pre
              style={{
                margin: 0,
                fontSize: 12,
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              <code>{code}</code>
            </pre>
          </Box>
        )}
      </Paper>

      {/* 全屏预览 Dialog */}
      <Dialog
        open={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        maxWidth="xl"
        fullWidth
        fullScreen
        PaperProps={{ sx: { borderRadius: 0 } }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1,
            px: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              icon={<CodeIcon sx={{ fontSize: 14 }} />}
              label={`${langLabel} 预览`}
              size="small"
              sx={{ height: 22, fontSize: 11 }}
            />
          </Box>
          <IconButton
            size="small"
            onClick={() => setFullscreenOpen(false)}
            sx={{ ml: 'auto' }}
          >
            <CodeIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </DialogTitle>
        <DialogContent
          sx={{
            p: 0,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <iframe
            srcDoc={htmlCode}
            sandbox="allow-scripts allow-same-origin"
            style={{
              width: '100%',
              flex: 1,
              border: 'none',
            }}
            title="fullscreen-code-preview"
          />
        </DialogContent>
      </Dialog>

      {/* 全局 CSS 动画 */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
};

// 导出工具函数供外部使用
export { containsPreviewableHTML };
export default CodePreview;
