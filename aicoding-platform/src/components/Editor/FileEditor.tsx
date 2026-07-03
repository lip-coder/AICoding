/**
 * 文件编辑器 - Apple 风格
 * 极简 UI，macOS 交通灯按钮，毛玻璃效果，SF 字体
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import { Save as SaveIcon, Close as CloseIcon, Visibility } from '@mui/icons-material';
import { readFile, writeFile } from '../../services/fileSystem';

interface FileEditorProps {
  filePath: string;
  fileName: string;
  onClose: () => void;
  onFileChanged?: () => void;
}

const EXT_COLORS: Record<string, string> = {
  ts: '#007acc', tsx: '#007acc', js: '#f5de19', jsx: '#f5de19',
  json: '#8e8e93', md: '#007aff', css: '#e44d26', html: '#e44d26',
  sql: '#ff9500', yaml: '#8e8e93', yml: '#8e8e93',
  py: '#3776ab', rs: '#dea584', go: '#00add8', java: '#ed8b00',
  swift: '#f05138', kt: '#7f52ff', dart: '#0175c2',
};

const LINE_HEIGHT = 22;
const PREVIEWABLE_EXTS = ['html', 'vue', 'md'];

const FileEditor: React.FC<FileEditorProps> = ({ filePath, fileName, onClose, onFileChanged }) => {
  const [content, setContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lineNumRef = useRef<HTMLDivElement>(null);
  const isDirty = content !== originalContent;

  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const langColor = EXT_COLORS[ext] || '#8e8e93';
  const lines = content.split('\n');
  const totalLines = lines.length;
  const canPreview = PREVIEWABLE_EXTS.includes(ext);

  const [splitRatio, setSplitRatio] = useState(0.6);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingSplit = useRef(false);

  useEffect(() => {
    readFile(filePath).then((r) => {
      if (r.content !== undefined) {
        setContent(r.content);
        setOriginalContent(r.content);
      }
    });
  }, [filePath]);

  const handleSave = useCallback(async () => {
    if (!isDirty || saving) return;
    setSaving(true);
    const result = await writeFile(filePath, content);
    setSaving(false);
    if (!result.error) {
      setOriginalContent(content);
      onFileChanged?.();
    }
  }, [content, filePath, isDirty, saving, onFileChanged]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  const syncScroll = () => {
    if (scrollRef.current && lineNumRef.current) {
      lineNumRef.current.scrollTop = scrollRef.current.scrollTop;
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingSplit.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      // 使用增量：鼠标移动距离 / 容器宽度
      const deltaPct = (e.clientX - dragStartX.current) / rect.width;
      const newVal = Math.max(0.15, Math.min(0.85, dragStartRatio.current + deltaPct));
      setSplitRatio(newVal);
    };
    const handleMouseUp = () => {
      if (!isDraggingSplit.current) return;
      isDraggingSplit.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleSplitDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingSplit.current = true;
    dragStartX.current = e.clientX;
    dragStartRatio.current = splitRatio;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const getPreviewHTML = (): string => {
    if (ext === 'md') {
      const html = content
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="lang-$1">$2</code></pre>')
        .replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^# (.+)$/gm, '<h1>$1</h1>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
        .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>')
        .replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
      return `<html><meta charset="utf-8"><meta name="color-scheme" content="light dark">
<style>*{margin:0;box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;padding:24px;line-height:1.7;color:#1d1d1f;background:#fbfbfd;max-width:720px;margin:auto}
@media(prefers-color-scheme:dark){body{color:#e5e5e7;background:#1c1c1e}}
h1{font-size:28px;font-weight:700;margin:24px 0 12px;letter-spacing:-0.02em}
h2{font-size:22px;font-weight:600;margin:20px 0 10px}
h3{font-size:17px;font-weight:600;margin:16px 0 8px}
p{margin:8px 0}strong{font-weight:600}code,pre{font-family:'SF Mono',Consolas,monospace;font-size:13px;background:#e8e8ed;border-radius:6px;padding:2px 6px}
@media(prefers-color-scheme:dark){code,pre{background:#2c2c2e}}
pre{padding:16px;overflow-x:auto;margin:12px 0;border:1px solid #e5e5ea}
@media(prefers-color-scheme:dark){pre{border-color:#38383a}}
a{color:#007aff;text-decoration:none}a:hover{text-decoration:underline}
ul{padding-left:20px;margin:8px 0}li{margin:4px 0}
</style></head><body><p>${html}</p></body></html>`;
    }
    return content;
  };

  // Apple 交通灯颜色
  const TrafficLight = () => (
    <Box sx={{ display: 'flex', gap: 0.6, alignItems: 'center', mr: 1.5 }}>
      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#ff5f57',
        '&:hover': { filter: 'brightness(0.85)' } }} component="span" />
      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#fdbc40',
        '&:hover': { filter: 'brightness(0.85)' } }} component="span" />
      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#28c840',
        '&:hover': { filter: 'brightness(0.85)' } }} component="span" />
    </Box>
  );

  return (
    <Box className="flex flex-col" sx={{ height: '100%', bgcolor: '#fbfbfd', fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif' }}>
      {/* macOS 风格标题栏 */}
      <Box className="flex items-center flex-shrink-0" sx={{
        height: 40, px: 2, bgcolor: 'rgba(18,18,26,0.95)', borderBottom: '1px solid rgba(255,0,255,0.2)',
        WebkitUserSelect: 'none', userSelect: 'none',
      }}>
        <TrafficLight />
        {/* 文件名 */}
        <Box className="flex items-center gap-1.5" sx={{ flex: 1, justifyContent: 'center' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: langColor, flexShrink: 0,
            boxShadow: `0 0 8px ${langColor}` }} />
          <Typography sx={{
            fontSize: 12, color: '#a0a0e0', fontWeight: 500,
            fontFamily: '"SF Mono","SFMono-Regular",Consolas,monospace',
            letterSpacing: '0.02em',
          }}>
            {fileName}
          </Typography>
          {isDirty && (
            <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#ffaa00', ml: 0.5,
              boxShadow: '0 0 8px #ffaa00', animation: 'breathe 2s ease-in-out infinite' }} />
          )}
        </Box>
        {/* 右侧操作 */}
        <Box className="flex items-center gap-1">
          {canPreview && <Visibility sx={{ fontSize: 15, color: '#00fff0', opacity: 0.7 }} />}
          <Tooltip title={isDirty ? '保存 (⌘S)' : '已保存'}>
            <span>
              <IconButton size="small" onClick={handleSave} disabled={!isDirty || saving}
                sx={{ color: isDirty ? '#ff00ff' : '#3a3a5a', width: 24, height: 24,
                  '&:hover': { bgcolor: 'rgba(255,0,255,0.1)', boxShadow: '0 0 10px rgba(255,0,255,0.3)' } }}>
                <SaveIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </span>
          </Tooltip>
          <IconButton size="small" onClick={onClose} sx={{ color: '#6a6a8a', width: 24, height: 24,
            '&:hover': { bgcolor: 'rgba(255,0,0,0.1)', color: '#ff3355' } }}>
            <CloseIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Box>
      </Box>

      {/* 编辑器主体 */}
      <Box ref={containerRef} className="flex flex-1" sx={{ minHeight: 0, overflow: 'hidden' }}>
        {/* 编辑区 */}
        <Box className="flex" sx={{ flex: canPreview ? `0 0 ${splitRatio * 100}%` : '1', minWidth: 0 }}>
          {/* 行号 */}
          <Box ref={lineNumRef} sx={{
            width: 48, flexShrink: 0, overflow: 'hidden',
            bgcolor: '#0c0c18', borderRight: '1px solid rgba(255,0,255,0.1)', py: 1,
          }}>
            {Array.from({ length: totalLines }, (_, i) => (
              <Box key={i} sx={{
                height: LINE_HEIGHT, lineHeight: `${LINE_HEIGHT}px`, textAlign: 'right', pr: 1,
                color: '#4a4a6a', fontSize: 11, userSelect: 'none',
                fontFamily: '"SF Mono","SFMono-Regular",Consolas,monospace',
              }}>
                {i + 1}
              </Box>
            ))}
          </Box>
          {/* 代码区 */}
          <Box ref={scrollRef} onScroll={syncScroll} sx={{ flex: 1, overflow: 'auto', bgcolor: '#0c0c18' }}>
            <textarea ref={textareaRef} value={content} onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
              style={{
                width: '100%', minHeight: `${totalLines * LINE_HEIGHT + 16}px`,
                padding: '8px 0 8px 10px',
                fontFamily: '"SF Mono","SFMono-Regular",Consolas,monospace',
                fontSize: 12.5, lineHeight: `${LINE_HEIGHT}px`, color: '#c0c0e0',
                background: 'transparent', border: 'none', outline: 'none', resize: 'none',
                whiteSpace: 'pre', overflow: 'auto', overflowY: 'auto', overflowX: 'auto',
                tabSize: 2, boxSizing: 'border-box',
              }} />
          </Box>
        </Box>

        {/* 分栏拖拽 */}
        {canPreview && (
          <Box onMouseDown={handleSplitDragStart} sx={{
            width: 4, cursor: 'col-resize', flexShrink: 0, bgcolor: 'rgba(255,0,255,0.2)',
            '&:hover': { bgcolor: '#ff00ff', boxShadow: '0 0 10px #ff00ff' },
            '&:active': { bgcolor: '#ff00ff', boxShadow: '0 0 10px #ff00ff' },
          }} />
        )}

        {/* 预览区 */}
        {canPreview && (
          <Box className="flex flex-col" sx={{ flex: `0 0 ${(1 - splitRatio) * 100}%`, minWidth: 120, bgcolor: '#0c0c18', borderLeft: '1px solid rgba(255,0,255,0.15)' }}>
            <Box sx={{
              height: 28, bgcolor: 'rgba(18,18,26,0.95)', borderBottom: '1px solid rgba(255,0,255,0.1)',
              display: 'flex', alignItems: 'center', px: 1.5, gap: 1,
            }}>
              <Visibility sx={{ fontSize: 13, color: '#00fff0' }} />
              <Typography sx={{ fontSize: 11, color: '#6a6a8a', fontFamily: '"SF Mono",monospace' }}>
                /* 实时预览 */
              </Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <iframe title="preview" srcDoc={getPreviewHTML()}
                style={{ width: '100%', height: '100%', border: 'none', background: '#0c0c18' }}
                sandbox="allow-scripts" />
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default FileEditor;
