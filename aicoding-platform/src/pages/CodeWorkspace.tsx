import React, { useState, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  IconButton,
  Button,
  Typography,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import {
  Code as CodeIcon,
  PlayArrow as PlayIcon,
  Settings as SettingsIcon,
  AccountTree as DesignIcon,
  ArrowBack as BackIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  KeyboardArrowDown as ArrowDownIcon,
} from '@mui/icons-material';
import FileTree from '../components/FileTree/FileTree';
import EditorTabs from '../components/Editor/EditorTabs';
import CodeEditor from '../components/Editor/CodeEditor';
import PreviewPanel from '../components/Preview/PreviewPanel';
import AIChat from '../components/AIChat/AIChat';
import StatusBar from '../components/StatusBar/StatusBar';
import { useLLMContext } from '../contexts/LLMContext';
import { sendMessage } from '../services/llm';
import type { ChatMessage } from '../types';

interface EditorFile {
  id: string;
  fileName: string;
  content: string;
  language: string;
  isDirty: boolean;
}

const mockFiles: Record<string, string> = {
  'src/components/Header.tsx': `import React from 'react';
import { AppBar, Toolbar, Typography } from '@mui/material';

interface HeaderProps {
  title: string;
}

const Header: React.FC<HeaderProps> = ({ title }) => {
  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6">{title}</Typography>
      </Toolbar>
    </AppBar>
  );
};

export default Header;`,
  'src/pages/Home.tsx': `import React from 'react';
import Header from '../components/Header';

const Home: React.FC = () => {
  return (
    <div>
      <Header title="首页" />
      <main style={{ padding: 24 }}>
        <h1>欢迎使用 AIcoding</h1>
        <p>这是一个 AI 驱动的全栈开发平台。</p>
      </main>
    </div>
  );
};

export default Home;`,
  'src/App.tsx': `import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;`,
  'package.json': `{
  "name": "my-project",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "@mui/material": "^5.16.0"
  }
}`,
  'README.md': `# My Project

## Getting Started

\`\`\`bash
npm install
npm run dev
\`\`\`

## Tech Stack

- React 18
- TypeScript
- MUI
`,
};

const initialTabs: EditorFile[] = [
  {
    id: '1',
    fileName: 'src/components/Header.tsx',
    content: mockFiles['src/components/Header.tsx'] || '',
    language: 'typescript',
    isDirty: false,
  },
  {
    id: '2',
    fileName: 'src/pages/Home.tsx',
    content: mockFiles['src/pages/Home.tsx'] || '',
    language: 'typescript',
    isDirty: false,
  },
  {
    id: '3',
    fileName: 'src/App.tsx',
    content: mockFiles['src/App.tsx'] || '',
    language: 'typescript',
    isDirty: true,
  },
];

const CodeWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [tabs, setTabs] = useState<EditorFile[]>(initialTabs);
  const [activeTabId, setActiveTabId] = useState<string>('1');
  const [projectAnchorEl, setProjectAnchorEl] = useState<null | HTMLElement>(null);
  const [rightPanelRatio, setRightPanelRatio] = useState<number>(40);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const activeFile = tabs.find((t) => t.id === activeTabId) || tabs[0];

  // ===== AI 对话状态与处理 =====

  const { activeConfig } = useLLMContext();

  const [aiMessages, setAiMessages] = useState<ChatMessage[]>([]);
  const [isAiResponding, setIsAiResponding] = useState<boolean>(false);
  const aiMessagesRef = useRef<ChatMessage[]>(aiMessages);
  aiMessagesRef.current = aiMessages;
  const aiAbortRef = useRef<AbortController | null>(null);

  const handleAiSend = useCallback(
    (content: string): void => {
      const userMessage: ChatMessage = {
        id: `cw-${String(Date.now())}`,
        role: 'user',
        content,
        timestamp: new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const updatedWithUser: ChatMessage[] = [
        ...aiMessagesRef.current,
        userMessage,
      ];
      setAiMessages(updatedWithUser);

      // 未配置 API Key 时给出提示
      if (!activeConfig || !activeConfig.apiKey) {
        const hintMsg: ChatMessage = {
          id: `cw-${String(Date.now() + 1)}`,
          role: 'assistant',
          content: '请先配置 API Key（在设置页面或模型菜单中添加模型配置）',
          timestamp: new Date().toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        setAiMessages([...updatedWithUser, hintMsg]);
        return;
      }

      // 取消上一次未完成的请求
      aiAbortRef.current?.abort();

      const controller = new AbortController();
      aiAbortRef.current = controller;

      // 添加「思考中」占位消息
      const thinkingId: string = `cw-${String(Date.now() + 2)}`;
      const thinkingMsg: ChatMessage = {
        id: thinkingId,
        role: 'assistant',
        content: '...',
        timestamp: new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setAiMessages((prev: ChatMessage[]) => [...prev, thinkingMsg]);
      setIsAiResponding(true);

      // 调用真实 LLM API
      sendMessage(activeConfig, updatedWithUser, controller.signal)
        .then((result: { content: string; error?: string }) => {
          if (result.error) {
            const errorMsg: ChatMessage = {
              id: thinkingId,
              role: 'assistant',
              content: `错误：${result.error}`,
              timestamp: new Date().toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            };
            setAiMessages((prev: ChatMessage[]) =>
              prev.map((m: ChatMessage) =>
                m.id === thinkingId ? errorMsg : m
              )
            );
          } else {
            const aiMsg: ChatMessage = {
              id: thinkingId,
              role: 'assistant',
              content: result.content,
              timestamp: new Date().toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            };
            setAiMessages((prev: ChatMessage[]) =>
              prev.map((m: ChatMessage) =>
                m.id === thinkingId ? aiMsg : m
              )
            );
          }
        })
        .catch(() => {
          // AbortError — 移除旧的 thinking 占位消息
          setAiMessages((prev: ChatMessage[]) =>
            prev.filter((m: ChatMessage) => m.id !== thinkingId)
          );
        })
        .finally(() => {
          setIsAiResponding(false);
        });
    },
    [activeConfig]
  );

  const handleSelectFile = useCallback(
    (fileName: string): void => {
      const existingTab = tabs.find((t) => t.fileName === fileName);
      if (existingTab) {
        setActiveTabId(existingTab.id);
        return;
      }

      const content = mockFiles[fileName] || '// File content loading...';
      const language = fileName.endsWith('.tsx') || fileName.endsWith('.ts')
        ? 'typescript'
        : fileName.endsWith('.json')
          ? 'json'
          : fileName.endsWith('.md')
            ? 'markdown'
            : 'text';

      const newTab: EditorFile = {
        id: String(Date.now()),
        fileName,
        content,
        language,
        isDirty: false,
      };

      setTabs([...tabs, newTab]);
      setActiveTabId(newTab.id);
    },
    [tabs]
  );

  const handleCloseTab = useCallback(
    (tabId: string, e: React.MouseEvent): void => {
      e.stopPropagation();
      const newTabs = tabs.filter((t) => t.id !== tabId);
      if (newTabs.length === 0) return;

      if (tabId === activeTabId) {
        const idx = tabs.findIndex((t) => t.id === tabId);
        const newActiveIdx = Math.min(idx, newTabs.length - 1);
        setActiveTabId(newTabs[newActiveIdx]!.id);
      }
      setTabs(newTabs);
    },
    [tabs, activeTabId]
  );

  const handleMouseDown = useCallback((): void => {
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent): void => {
      if (!isDragging) return;
      const container = e.currentTarget as HTMLElement;
      const rect = container.getBoundingClientRect();
      const fileTreeWidth = 260;
      const availableWidth = rect.width - fileTreeWidth;
      const mouseX = e.clientX - rect.left - fileTreeWidth;
      const ratio = (mouseX / availableWidth) * 100;
      setRightPanelRatio(Math.max(20, Math.min(60, 100 - ratio)));
    },
    [isDragging]
  );

  const handleMouseUp = useCallback((): void => {
    setIsDragging(false);
  }, []);

  return (
    <Box
      className="flex flex-col h-screen overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      sx={{ userSelect: isDragging ? 'none' : 'auto' }}
    >
      {/* ===== Top Navigation Bar ===== */}
      <Box
        className="flex items-center h-12 px-3 flex-shrink-0"
        sx={{
          bgcolor: '#252526',
          borderBottom: '1px solid #3c3c3c',
          color: '#cccccc',
        }}
      >
        {/* Logo */}
        <Tooltip title="返回仪表盘">
          <IconButton
            size="small"
            onClick={() => navigate('/dashboard')}
            sx={{ color: '#ccc', mr: 0.5 }}
          >
            <BackIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>

        <Box
          className="flex items-center justify-center mr-3"
          sx={{
            width: 26,
            height: 26,
            borderRadius: '6px',
            background: 'linear-gradient(135deg, #0078d4 0%, #5c6bc0 100%)',
          }}
        >
          <CodeIcon sx={{ fontSize: 14, color: '#fff' }} />
        </Box>

        {/* Project Name Dropdown */}
        <Box
          className="flex items-center gap-1 px-2 py-1 rounded cursor-pointer hover:bg-sidebar-hover mr-3"
          onClick={(e) => setProjectAnchorEl(e.currentTarget)}
        >
          <Typography sx={{ fontSize: 13, color: '#ccc' }}>
            电商平台后端
          </Typography>
          <ArrowDownIcon sx={{ fontSize: 16 }} />
        </Box>

        <Menu
          anchorEl={projectAnchorEl}
          open={Boolean(projectAnchorEl)}
          onClose={() => setProjectAnchorEl(null)}
          PaperProps={{
            sx: { bgcolor: '#2d2d2d', color: '#ccc', minWidth: 200 },
          }}
        >
          <MenuItem onClick={() => setProjectAnchorEl(null)}>
            <ListItemText>电商平台后端</ListItemText>
          </MenuItem>
          <MenuItem onClick={() => { setProjectAnchorEl(null); navigate('/dashboard'); }}>
            <ListItemText>返回项目列表</ListItemText>
          </MenuItem>
        </Menu>

        {/* Mode Switch */}
        <ToggleButtonGroup
          size="small"
          value="code"
          exclusive
          sx={{
            mr: 2,
            '& .MuiToggleButton-root': {
              color: '#999',
              borderColor: '#555',
              fontSize: 12,
              px: 1.5,
              py: 0.3,
              '&.Mui-selected': {
                color: '#fff',
                bgcolor: '#0078d4',
              },
            },
          }}
        >
          <ToggleButton
            value="code"
            onClick={() => {}}
          >
            <CodeIcon sx={{ fontSize: 14, mr: 0.5 }} />
            代码
          </ToggleButton>
          <ToggleButton
            value="design"
            onClick={() => navigate(`/project/${id}/design`)}
          >
            <DesignIcon sx={{ fontSize: 14, mr: 0.5 }} />
            设计
          </ToggleButton>
        </ToggleButtonGroup>

        <Box className="flex-1" />

        {/* Action Buttons */}
        <Tooltip title="保存 (Ctrl+S)">
          <IconButton size="small" sx={{ color: '#ccc', mr: 0.5 }}>
            <SaveIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="刷新预览">
          <IconButton size="small" sx={{ color: '#ccc', mr: 0.5 }}>
            <RefreshIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>

        <Button
          variant="contained"
          size="small"
          startIcon={<PlayIcon sx={{ fontSize: 16 }} />}
          sx={{
            mr: 1,
            fontSize: 11,
            py: 0.3,
            px: 1.5,
            bgcolor: '#28a745',
            '&:hover': { bgcolor: '#218838' },
            minWidth: 'auto',
          }}
        >
          运行
        </Button>

        <IconButton
          size="small"
          sx={{ color: '#ccc' }}
          onClick={() => navigate('/settings')}
        >
          <SettingsIcon sx={{ fontSize: 17 }} />
        </IconButton>
      </Box>

      {/* ===== Main Content Area ===== */}
      <Box className="flex flex-1 overflow-hidden">
        {/* Left: File Tree (260px) */}
        <Box
          className="flex-shrink-0 overflow-y-auto"
          sx={{
            width: 260,
            bgcolor: '#252526',
            borderRight: '1px solid #3c3c3c',
          }}
        >
          <FileTree onSelectFile={handleSelectFile} />
        </Box>

        {/* Center + Right container */}
        <Box className="flex flex-1 overflow-hidden">
          {/* Center: Editor Area */}
          <Box
            className="flex flex-col overflow-hidden"
            sx={{ flex: rightPanelRatio === 100 ? '1 1 100%' : `1 1 ${100 - rightPanelRatio}%` }}
          >
            <EditorTabs
              tabs={tabs}
              activeTabId={activeTabId}
              onSelectTab={setActiveTabId}
              onCloseTab={handleCloseTab}
            />
            <Box className="flex-1 overflow-hidden">
              <CodeEditor
                content={activeFile?.content || ''}
                language={activeFile?.language || 'text'}
                fileName={activeFile?.fileName || ''}
              />
            </Box>
          </Box>

          {/* Resize Handle */}
          {rightPanelRatio < 100 && (
            <Box
              className="flex-shrink-0 cursor-col-resize relative group"
              sx={{
                width: 4,
                bgcolor: '#3c3c3c',
                '&:hover': { bgcolor: '#0078d4' },
              }}
              onMouseDown={handleMouseDown}
            >
              <Box
                className="absolute inset-y-0 -left-1 -right-1"
                sx={{ zIndex: 10 }}
              />
            </Box>
          )}

          {/* Right: Preview + AI Chat (40% by default) */}
          <Box
            className="flex flex-col overflow-hidden"
            sx={{ flex: rightPanelRatio === 100 ? '0 0 0px' : `1 1 ${rightPanelRatio}%` }}
          >
            {/* Preview Panel (top half) */}
            <Box className="flex-1 overflow-hidden border-b border-panel-border">
              <PreviewPanel />
            </Box>
            {/* AI Chat (bottom half) */}
            <Box className="flex-1 overflow-hidden">
              <AIChat
                messages={aiMessages}
                onSend={handleAiSend}
                selectedModel={activeConfig}
                placeholder={activeConfig ? `向 ${activeConfig.name} 发送消息，Enter 发送...` : undefined}
              />
            </Box>
          </Box>
        </Box>
      </Box>

      {/* ===== Bottom Status Bar ===== */}
      <StatusBar
        branch="main"
        saveStatus="已保存"
        cursorLine={1}
        cursorColumn={1}
        encoding="UTF-8"
        language={activeFile?.language || 'text'}
      />
    </Box>
  );
};

export default CodeWorkspace;
