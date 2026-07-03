import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Box,
  Chip,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Code as CodeIcon,
  AccountCircle as AccountIcon,
  Add as AddIcon,
  History as HistoryIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useLLMContext } from '../contexts/LLMContext';
import useLocalStorage from '../hooks/useLocalStorage';
import AIChat from '../components/AIChat/AIChat';
import { streamMessage } from '../services/llm';
import { getSkillById } from '../services/skills';

import ProjectSidebar from '../components/ProjectSidebar/ProjectSidebar';
import OnboardingGuide from '../components/OnboardingGuide/OnboardingGuide';
import WelcomePage from '../components/WelcomePage/WelcomePage';
import { isElectron, selectDirectory, readDir } from '../services/fileSystem';
import { generateToolSystemPrompt } from '../tools/registry';
import { parseToolCommands, stripToolCommands, executeToolCommands, type ToolResult } from '../services/toolExecutor';
import FileEditor from '../components/Editor/FileEditor';
import type { Workspace, ChatMessage, Project, ChatSession, Skill } from '../types';
import { cyberpunkCSS } from '../styles/cyberpunk';

/** 历史对话条目 */
export interface ChatHistoryItem {
  id: string;
  createdAt: number;
  summary: string;
  messages: ChatMessage[];
}

// ===== 常量 =====

const CHAT_STORAGE_KEY = 'aicoding-chat-default';
const CHAT_HISTORY_KEY = 'aicoding-chat-history';
const SIDEBAR_STORAGE_KEY = 'aicoding-sidebar-collapsed';

const mockProjects: Project[] = [
  {
    id: '1',
    name: '电商平台后端',
    techStack: ['Go', 'Gin', 'PostgreSQL'],
    lastModified: '2025-01-15 14:30',
    description: '基于微服务架构的电商平台后端系统',
  },
  {
    id: '2',
    name: '用户管理微服务',
    techStack: ['Java', 'Spring Boot', 'MySQL'],
    lastModified: '2025-01-14 10:20',
    description: '统一的用户认证与权限管理微服务',
  },
  {
    id: '3',
    name: '前端管理后台',
    techStack: ['React', 'TypeScript', 'Ant Design'],
    lastModified: '2025-01-13 16:45',
    description: '企业内部管理系统前端界面',
  },
  {
    id: '4',
    name: '数据分析平台',
    techStack: ['Python', 'FastAPI', 'MongoDB'],
    lastModified: '2025-01-12 09:15',
    description: '实时数据采集与分析平台',
  },
  {
    id: '5',
    name: '消息推送服务',
    techStack: ['Node.js', 'Express', 'Redis'],
    lastModified: '2025-01-11 11:00',
    description: '支持多渠道的消息推送微服务',
  },
  {
    id: '6',
    name: 'API 网关服务',
    techStack: ['Go', 'Kong', 'Docker'],
    lastModified: '2025-01-10 08:30',
    description: '统一 API 网关，负责路由与限流',
  },
];

interface NewProjectForm {
  name: string;
  description: string;
  techStack: string;
}

const techStackColorMap: Record<string, string> = {
  'Go': '#00ADD8',
  'Java': '#ED8B00',
  'Python': '#3776AB',
  'React': '#61DAFB',
  'TypeScript': '#3178C6',
  'Node.js': '#339933',
  'Gin': '#00ADD8',
  'Spring Boot': '#6DB33F',
  'FastAPI': '#009688',
  'Express': '#000000',
};

/** 读取 localStorage 中的对话历史 */
function loadChatMessages(): ChatMessage[] {
  try {
    const raw: string | null = localStorage.getItem(CHAT_STORAGE_KEY);
    if (raw) {
      const session: ChatSession = JSON.parse(raw) as ChatSession;
      return session.messages ?? [];
    }
  } catch {
    // 解析失败，返回空数组
  }
  return [];
}

/** 持久化对话历史到 localStorage */
function saveChatMessages(messages: ChatMessage[]): void {
  const session: ChatSession = {
    sessionId: 'home',
    messages,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // 静默失败
  }
}

// ===== 历史对话存储 =====

/** 读取所有历史对话 */
function loadChatHistory(): ChatHistoryItem[] {
  try {
    const raw = localStorage.getItem(CHAT_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** 保存所有历史对话 */
function saveChatHistory(items: ChatHistoryItem[]): void {
  try {
    localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(items));
  } catch {
    // 静默失败
  }
}

/** 从消息列表生成摘要（取第一条用户消息的前 30 个字） */
function generateSummary(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === 'user');
  if (!firstUser) return '空对话';
  const text = firstUser.content.replace(/[\n\r]/g, ' ').trim();
  return text.length > 30 ? text.slice(0, 30) + '...' : text;
}

/** 格式化日期时间 */
function formatDateTime(ts: number): string {
  return new Date(ts).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 处理 AI 回复中的 @tool: 指令并返回更新后的消息列表 */
async function processToolCommands(
  aiMsgId: string,
  aiContent: string,
  messages: ChatMessage[],
  saveFn: (msgs: ChatMessage[]) => void
): Promise<ChatMessage[]> {
  const commands = parseToolCommands(aiContent);
  if (commands.length === 0) return messages;

  // 将 @tool:xxx 替换为可见的调用标记
  let displayContent = aiContent;
  const toolLabels: Record<string, string> = {
    'write-doc': '文档编写',
    'write-code': '代码编写',
    'write-sql': 'SQL 生成',
    'read-file': '文件读取',
    'create-dir': '创建文件夹',
    'delete': '删除',
    'rename': '重命名',
    'create-tool': '创建工具',
    'list-tools': '查看工具',
  };
  for (const cmd of commands) {
    const label = toolLabels[cmd.action] || cmd.action;
    displayContent = displayContent.replace(
      new RegExp(`@tool:${cmd.action}[^\\n]*`, 'g'),
      `\n> 🔧 **调用工具：${label}** — ${Object.values(cmd.params).slice(0, 2).join(', ')}\n`
    );
  }

  let updated = messages.map((m) =>
    m.id === aiMsgId ? { ...m, content: displayContent } : m
  );
  saveFn(updated);

  // 逐个执行工具命令并添加结果消息
  const results = await executeToolCommands(commands);
  const resultMsgs: ChatMessage[] = results.map((r) => ({
    id: String(Date.now() + Math.random()),
    role: 'assistant' as const,
    content: r.success
      ? `✅ ${r.message}`
      : `❌ ${r.message}`,
    timestamp: formatTimestamp(),
  }));

  updated = [...updated, ...resultMsgs];
  saveFn(updated);
  return updated;
}

/** 创建当前时间的格式化字符串 */
function formatTimestamp(): string {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasConfig, activeConfig } = useLLMContext();

  // 侧边栏折叠状态（localStorage 持久化）
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    SIDEBAR_STORAGE_KEY,
    false
  );

  // 对话消息（从 localStorage 加载）
  const [messages, setMessages] = useState<ChatMessage[]>(loadChatMessages);

  // 消息列表的 ref，始终保持最新值，避免闭包陈旧问题
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  // AI 是否正在响应中
  const [isAiResponding, setIsAiResponding] = useState<boolean>(false);

  // AbortController ref — 用于取消上一次的请求
  const abortControllerRef = useRef<AbortController | null>(null);

  // 深度思考模式
  const [isThinkingMode, setIsThinkingMode] = useState<boolean>(false);
  const isThinkingModeRef = useRef<boolean>(false);
  isThinkingModeRef.current = isThinkingMode;

  // 技能管理（多选）
  const [activeSkillIds, setActiveSkillIds] = useState<string[]>([]);
  const activeSkillIdsRef = useRef<string[]>(activeSkillIds);
  activeSkillIdsRef.current = activeSkillIds;

  // @工具管理（多选）
  const [activeToolNames, setActiveToolNames] = useState<string[]>([]);

  /** 切换工具激活 */
  const handleToggleTool = useCallback((name: string) => {
    setActiveToolNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  }, []);

  /** 从 ID 列表查找完整 Skill 对象 */
  const getActiveSkills = useCallback((): Skill[] => {
    return activeSkillIdsRef.current
      .map((id) => getSkillById(id))
      .filter((s): s is Skill => s !== null);
  }, []);

  /** 切换技能激活 */
  const handleToggleSkill = useCallback((id: string) => {
    setActiveSkillIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }, []);

  // 项目列表
  const [projects, setProjects] = useState<Project[]>(mockProjects);

  // ===== 多工作区管理 =====
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const workspacesRef = useRef<Workspace[]>(workspaces);
  workspacesRef.current = workspaces;

  /** 添加工作区 */
  const handleAddWorkspace = useCallback(async () => {
    if (!isElectron) return;
    const dir = await selectDirectory();
    if (!dir) return;
    const name = dir.split(/[/\\]/).filter(Boolean).pop() || '工作区';
    const newWs: Workspace = {
      id: 'ws_' + String(Date.now()),
      path: dir,
      name,
      expanded: true,
      dirStack: [dir],
      entries: [],
      expandedDirs: {},
    };
    // 读取根目录
    const entries = await readDir(dir);
    newWs.entries = entries;
    setWorkspaces((prev) => [...prev, newWs]);
  }, []);

  /** 切换工作区展开/折叠 */
  const handleToggleWorkspace = useCallback((wsId: string) => {
    setWorkspaces((prev) =>
      prev.map((ws) => (ws.id === wsId ? { ...ws, expanded: !ws.expanded } : ws))
    );
  }, []);

  /** 删除工作区 */
  const handleRemoveWorkspace = useCallback((wsId: string) => {
    setWorkspaces((prev) => prev.filter((ws) => ws.id !== wsId));
  }, []);

  /** 展开/折叠文件夹（内联树形） */
  const handleToggleDir = useCallback((wsId: string, dirPath: string) => {
    setWorkspaces((prev) =>
      prev.map((ws) => {
        if (ws.id !== wsId) return ws;
        const alreadyExpanded = dirPath in ws.expandedDirs;
        if (alreadyExpanded) {
          // 折叠：删除
          const { [dirPath]: _, ...rest } = ws.expandedDirs;
          return { ...ws, expandedDirs: rest };
        }
        // 展开：异步加载子文件
        readDir(dirPath).then((entries) => {
          setWorkspaces((p) =>
            p.map((w) =>
              w.id === wsId
                ? { ...w, expandedDirs: { ...w.expandedDirs, [dirPath]: entries } }
                : w
            )
          );
        });
        // 立即置 null 表示加载中
        return { ...ws, expandedDirs: { ...ws.expandedDirs, [dirPath]: null } };
      })
    );
  }, []);

  /** 返回上级目录 */
  const handleGoBack = useCallback((wsId: string) => {
    setWorkspaces((prev) =>
      prev.map((ws) => {
        if (ws.id !== wsId || ws.dirStack.length <= 1) return ws;
        const newStack = ws.dirStack.slice(0, -1);
        readDir(newStack[newStack.length - 1]).then((entries) => {
          setWorkspaces((p) =>
            p.map((w) => (w.id === wsId ? { ...w, dirStack: newStack, entries } : w))
          );
        });
        return ws;
      })
    );
  }, []);

  /** 刷新某个工作区的当前目录 */
  const handleRefreshWorkspace = useCallback((wsId: string) => {
    const ws = workspacesRef.current.find((w) => w.id === wsId);
    if (!ws || ws.dirStack.length === 0) return;
    const currentDir = ws.dirStack[ws.dirStack.length - 1];
    readDir(currentDir).then((entries) => {
      setWorkspaces((prev) =>
        prev.map((w) => (w.id === wsId ? { ...w, entries } : w))
      );
    });
  }, []);

  /** 工具执行后刷新所有工作区 */
  const refreshAllWorkspaces = useCallback(() => {
    workspacesRef.current.forEach((ws) => {
      if (ws.dirStack.length > 0) {
        const currentDir = ws.dirStack[ws.dirStack.length - 1];
        readDir(currentDir).then((entries) => {
          setWorkspaces((prev) =>
            prev.map((w) => (w.id === ws.id ? { ...w, entries } : w))
          );
        });
      }
    });
  }, []);

  // 新建项目对话框
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [newProject, setNewProject] = useState<NewProjectForm>({
    name: '',
    description: '',
    techStack: '',
  });

  // 文件编辑器状态（多页签）
  interface OpenFileTab {
    id: string;
    path: string;
    name: string;
  }
  const [openFiles, setOpenFiles] = useState<OpenFileTab[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);

  const handleFileOpen = useCallback((filePath: string, fileName: string) => {
    setOpenFiles((prev) => {
      const existing = prev.find((f) => f.path === filePath);
      if (existing) {
        setActiveFileId(existing.id);
        return prev;
      }
      const newTab: OpenFileTab = { id: String(Date.now()), path: filePath, name: fileName };
      setActiveFileId(newTab.id);
      return [...prev, newTab];
    });
  }, []);

  const handleCloseFile = useCallback((tabId: string) => {
    setOpenFiles((prev) => {
      const idx = prev.findIndex((f) => f.id === tabId);
      if (idx < 0) return prev;
      const next = prev.filter((f) => f.id !== tabId);
      // 如果关闭的是当前激活的 tab，切换到相邻 tab
      if (activeFileId === tabId && next.length > 0) {
        setActiveFileId(next[Math.min(idx, next.length - 1)].id);
      } else if (next.length === 0) {
        setActiveFileId(null);
      }
      return next;
    });
  }, [activeFileId]);

  // ===== 消息处理 =====

  const handleSend = useCallback(
    (content: string): void => {
      // 1. 构建用户消息
      const userMessage: ChatMessage = {
        id: String(Date.now()),
        role: 'user',
        content,
        timestamp: formatTimestamp(),
      };

      const updatedWithUser: ChatMessage[] = [
        ...messagesRef.current,
        userMessage,
      ];
      setMessages(updatedWithUser);
      saveChatMessages(updatedWithUser);

      // 2. 未配置 API Key 时给出提示（不走 API 调用）
      if (!activeConfig || !activeConfig.apiKey) {
        const hintMsg: ChatMessage = {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: '请先配置 API Key（在设置页面或模型菜单中添加模型配置）',
          timestamp: formatTimestamp(),
        };
        const updatedWithHint: ChatMessage[] = [...updatedWithUser, hintMsg];
        setMessages(updatedWithHint);
        saveChatMessages(updatedWithHint);
        return;
      }

      // 3. 取消上一次未完成的请求
      abortControllerRef.current?.abort();

      // 4. 创建新的 AbortController
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // 5. 添加「思考中」占位消息（含技能名称用于调试）
      const thinkingId: string = String(Date.now() + 2);
      const skillsNow = getActiveSkills();
      const activeSkillNames = skillsNow.map(s => s.name).join(', ');
      const thinkingPlaceholder = activeSkillNames
        ? `[技能: ${activeSkillNames}] 思考中...`
        : '...';
      const thinkingMsg: ChatMessage = {
        id: thinkingId,
        role: 'assistant',
        content: thinkingPlaceholder,
        timestamp: formatTimestamp(),
      };
      setMessages((prev: ChatMessage[]) => {
        const next: ChatMessage[] = [...prev, thinkingMsg];
        saveChatMessages(next);
        return next;
      });

      setIsAiResponding(true);

      // 6. 构建技能指令 + @工具指令
      const skillInstructions = skillsNow.length > 0
        ? skillsNow.map(
            (s) => `【技能指令 - ${s.name}】\n${s.instructions}`
          ).join('\n\n')
        : null;

      // 构建活跃工具的说明
      const toolInstructions = activeToolNames.length > 0
        ? activeToolNames.map((name) => `【工具 - ${name}】用户已激活此工具，请根据工具用途回应用户`).join('\n')
        : null;

      const apiMessages = updatedWithUser.map(({ role, content }) => ({ role, content }));

      // 注入文件系统工具提示（仅在 Electron 桌面版可用）
      const firstWs = workspacesRef.current[0];
      if (isElectron && firstWs) {
        const toolPrompt = generateToolSystemPrompt();
        // 构建当前文件列表（取第一个展开的工作区的文件）
        const expandedWs = workspacesRef.current.find((w) => w.expanded) || firstWs;
        const fileList = (expandedWs?.entries || [])
          .map((f) => `  ${f.isDirectory ? '📁' : '📄'} ${f.name}`)
          .join('\n');
        const fileContext = expandedWs && expandedWs.entries.length > 0
          ? `\n当前目录下的文件：\n${fileList}\n`
          : '\n当前目录为空或用 `@tool:read-dir path="..."` 查看其他目录内容。\n';

        apiMessages.unshift({
          role: 'system',
          content: `你是 AIcoding 桌面版，可以在用户电脑上执行文件操作。\n当前工作区路径：${firstWs.path}${fileContext}\n${toolPrompt}`,
        });
      }

      // 注入通用格式规范
      apiMessages.unshift({
        role: 'system',
        content: '## 输出格式要求\n- **所有代码**（包括 HTML、CSS、JavaScript、TypeScript、SQL、JSON、YAML 等）必须放在 Markdown 代码块中，使用正确的语言标识。\n- **禁止**将代码以纯文本、行内代码或多段零散文本的方式展示。\n- 解释说明文字放在代码块外部，代码统一放在代码块内部。',
      });

      if (skillInstructions) {
        // 将技能指令作为 system 消息插入对话开头
        apiMessages.unshift({ role: 'system', content: skillInstructions });
      }

      if (toolInstructions) {
        apiMessages.push({ role: 'system', content: toolInstructions });
      }

      // 统一使用流式回复（深度思考模式仅控制是否显示 reasoning_content）
      let accumulatedContent = '';
      let accumulatedThinking = '';

      streamMessage(
        activeConfig,
        apiMessages,
        {
          onContent(chunk: string) {
            accumulatedContent += chunk;
            setMessages((prev: ChatMessage[]) => {
              const next: ChatMessage[] = prev.map((m: ChatMessage) =>
                m.id === thinkingId
                  ? {
                      ...m,
                      content: accumulatedContent + '...',
                      thinking: isThinkingModeRef.current ? (accumulatedThinking || undefined) : undefined,
                    }
                  : m
              );
              saveChatMessages(next);
              return next;
            });
          },
          onThinking(chunk: string) {
            if (!isThinkingModeRef.current) return;
            accumulatedThinking += chunk;
            setMessages((prev: ChatMessage[]) => {
              const next: ChatMessage[] = prev.map((m: ChatMessage) =>
                m.id === thinkingId
                  ? { ...m, content: accumulatedContent || '思考中...', thinking: accumulatedThinking || undefined }
                  : m
              );
              saveChatMessages(next);
              return next;
            });
          },
          onDone() {
            const finalContent = accumulatedContent || '(无回复)';
            setMessages((prev: ChatMessage[]) => {
              const next: ChatMessage[] = prev.map((m: ChatMessage) =>
                m.id === thinkingId
                  ? {
                      ...m,
                      content: finalContent,
                      thinking: isThinkingModeRef.current ? (accumulatedThinking || undefined) : undefined,
                    }
                  : m
              );
              saveChatMessages(next);
              // 异步处理工具命令（替换 @tool: 标记 + 执行）
              processToolCommands(thinkingId, finalContent, next, saveChatMessages)
                .then((processed) => {
                  setMessages(processed);
              // 如果有工作区，刷新侧边栏文件树
              setTimeout(() => refreshAllWorkspaces(), 500);
                });
              return next;
            });
            setIsAiResponding(false);
          },
          onError(error: string) {
            setMessages((prev: ChatMessage[]) => {
              const next: ChatMessage[] = prev.map((m: ChatMessage) =>
                m.id === thinkingId
                  ? { ...m, content: `错误：${error}`, thinking: accumulatedThinking || undefined }
                  : m
              );
              saveChatMessages(next);
              return next;
            });
            setIsAiResponding(false);
          },
        },
        controller.signal
      );
    },
    [activeConfig, getActiveSkills]
  );

  // ===== 侧边栏 =====

  const handleToggleSidebar = useCallback((): void => {
    setSidebarCollapsed((prev: boolean) => !prev);
  }, [setSidebarCollapsed]);

  // ===== 项目操作 =====

  const handleSelectProject = useCallback(
    (id: string): void => {
      navigate(`/project/${id}/code`);
    },
    [navigate]
  );

  const handleCreateProject = (): void => {
    if (!newProject.name.trim()) return;

    const project: Project = {
      id: String(Date.now()),
      name: newProject.name.trim(),
      description: newProject.description.trim(),
      techStack: newProject.techStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      lastModified: new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setProjects([project, ...projects]);
    setNewProject({ name: '', description: '', techStack: '' });
    setDialogOpen(false);

    navigate(`/project/${project.id}/code`);
  };

  // ===== 登出 =====

  const handleLogout = (): void => {
    navigate('/login');
  };

  // ===== 新对话 & 历史对话 =====

  const [confirmNewChatOpen, setConfirmNewChatOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatHistoryItem[]>(loadChatHistory);
  const [fillText, setFillText] = useState<string>('');

  /** 示例点击：填入输入框 */

  /** 开启新对话：保存当前对话到历史，再清空 */
  const handleNewChat = (): void => {
    if (messages.length > 0) {
      const item: ChatHistoryItem = {
        id: String(Date.now()),
        createdAt: Date.now(),
        summary: generateSummary(messages),
        messages,
      };
      const updated = [item, ...loadChatHistory()];
      saveChatHistory(updated);
      setChatHistory(updated);
    }
    setMessages([]);
    saveChatMessages([]);
    setConfirmNewChatOpen(false);
  };

  /** 加载历史对话到当前会话 */
  const handleLoadFromHistory = (item: ChatHistoryItem): void => {
    // 如果当前有对话，先保存到历史
    if (messages.length > 0) {
      const saveItem: ChatHistoryItem = {
        id: String(Date.now()),
        createdAt: Date.now(),
        summary: generateSummary(messages),
        messages,
      };
      const updated = [saveItem, ...loadChatHistory()];
      saveChatHistory(updated);
      setChatHistory(updated);
    }
    // 加载选中的历史
    setMessages(item.messages);
    saveChatMessages(item.messages);
    setHistoryOpen(false);
  };

  /** 删除一条历史对话 */
  const handleDeleteHistoryItem = (id: string): void => {
    const updated = chatHistory.filter((item) => item.id !== id);
    saveChatHistory(updated);
    setChatHistory(updated);
  };

  // ===== 渲染 =====

  // 注入赛博朋克样式
  useEffect(() => {
    const styleId = 'cyberpunk-style';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = cyberpunkCSS;
      document.head.appendChild(style);
    }
  }, []);

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#0a0a0f',
        overflow: 'hidden',
        backgroundImage:
          'linear-gradient(rgba(255,0,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,240,0.03) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    >
      {/* ===== 精简顶栏 ===== */}
      <AppBar
        position="static"
        elevation={0}
        sx={{
          bgcolor: 'rgba(10,10,15,0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255,0,255,0.2)',
          color: '#e0e0ff',
          height: 48,
          flexShrink: 0,
        }}
      >
        <Toolbar
          sx={{
            minHeight: '48px !important',
            height: 48,
            px: 2,
          }}
        >
          {/* 左侧 Logo */}
          <Box
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate('/')}
            sx={{ userSelect: 'none' }}
          >
            <Box
              className="flex items-center justify-center"
              sx={{
                width: 28,
                height: 28,
                borderRadius: '7px',
                background:
                  'linear-gradient(135deg, #ff00ff 0%, #7000ff 50%, #00fff0 100%)',
                boxShadow: '0 0 15px rgba(255,0,255,0.5)',
              }}
            >
              <CodeIcon sx={{ fontSize: 16, color: '#fff' }} />
            </Box>
            <Typography
              variant="h6"
              className="glitch"
              sx={{ fontWeight: 900, fontSize: 16, lineHeight: 1, fontFamily: '"Orbitron",monospace', letterSpacing: '0.05em' }}
            >
              <span className="neon-text-pink">AI</span><span className="neon-text-cyan">coding</span>
            </Typography>
          </Box>

          <Box className="flex-1" />

          {/* 新对话 + 历史对话 */}
          <IconButton size="small" onClick={() => setConfirmNewChatOpen(true)} title="开启新对话"
            sx={{ color: '#6a6a8a', '&:hover': { color: '#ff00ff', textShadow: '0 0 10px #ff00ff' } }}>
            <AddIcon sx={{ fontSize: 20 }} />
          </IconButton>
          <IconButton size="small" onClick={() => { setChatHistory(loadChatHistory()); setHistoryOpen(true); }} title="加载历史对话"
            sx={{ color: '#6a6a8a', mr: 0.5, '&:hover': { color: '#00fff0', textShadow: '0 0 10px #00fff0' } }}>
            <HistoryIcon sx={{ fontSize: 20 }} />
          </IconButton>

          {/* 右侧设置 + 用户 */}
          <IconButton size="small" onClick={() => navigate('/settings')}
            sx={{ color: '#6a6a8a', mr: 0.5, '&:hover': { color: '#7000ff', textShadow: '0 0 10px #7000ff' } }}>
            <SettingsIcon sx={{ fontSize: 20 }} />
          </IconButton>

          <IconButton size="small" onClick={handleLogout}>
            <AccountIcon sx={{ fontSize: 22 }} />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* ===== 主体区域：侧边栏 + 对话区 ===== */}
      <Box
        className="flex flex-1"
        sx={{ minHeight: 0, overflow: 'hidden' }}
      >
        {/* 左侧项目侧边栏 */}
        <ProjectSidebar
          projects={projects}
          collapsed={sidebarCollapsed}
          onToggle={handleToggleSidebar}
          onSelectProject={handleSelectProject}
          onNewProject={() => setDialogOpen(true)}
          workspaces={workspaces}
          isElectron={isElectron}
          onAddWorkspace={handleAddWorkspace}
          onToggleWorkspace={handleToggleWorkspace}
          onRemoveWorkspace={handleRemoveWorkspace}
          onToggleDir={handleToggleDir}
          onGoBack={handleGoBack}
          onRefreshWorkspace={handleRefreshWorkspace}
          onFileOpen={handleFileOpen}
        />

        {/* 右侧主内容区 */}
        <Box
          className="flex flex-col flex-1"
          sx={{ minWidth: 0, height: '100%', overflow: 'hidden' }}
        >
          {/* 条件渲染：无配置 → 引导卡片 / 有配置 → 对话界面 */}
          {!hasConfig ? (
            <OnboardingGuide
              onGoToSettings={() => navigate('/settings')}
            />
          ) : null}
          {hasConfig && (
            <Box className="flex flex-col flex-1" sx={{ minHeight: 0, overflow: 'hidden' }}>
              {/* 编辑器面板（有文件时占满，无文件时隐藏） */}
              {openFiles.length > 0 && (
                <Box className="flex flex-col" sx={{ flex: 1, minHeight: 0, bgcolor: '#0c0c18' }}>
                  {/* 页签栏 */}
                  <Box className="flex items-center" sx={{ height: 34, bgcolor: 'rgba(12,12,24,0.95)', overflow: 'hidden', borderBottom: '1px solid rgba(255,0,255,0.15)' }}>
                    <Box className="flex items-center" sx={{ overflowX: 'auto', flex: 1 }}>
                      {openFiles.map((tab) => {
                        const ext = tab.name.split('.').pop()?.toLowerCase() || '';
                        const dotColor = ({ ts: '#007acc', tsx: '#007acc', js: '#f5de19', jsx: '#f5de19', json: '#8e8e93', md: '#007aff', css: '#e44d26', html: '#e44d26', sql: '#ff9500', py: '#3776ab' })[ext] || '#8e8e93';
                        const isActive = tab.id === activeFileId;
                        return (
                          <Box key={tab.id} onClick={() => setActiveFileId(tab.id)}
                            sx={{ display: 'flex', alignItems: 'center', gap: 0.5, cursor: 'pointer', height: 34, px: 1.5, flexShrink: 0,
                              bgcolor: isActive ? 'rgba(255,0,255,0.08)' : 'transparent',
                              borderRight: '1px solid rgba(255,0,255,0.1)',
                              borderBottom: isActive ? '2px solid #ff00ff' : '2px solid transparent',
                              boxShadow: isActive ? 'inset 0 0 20px rgba(255,0,255,0.05)' : 'none',
                              '&:hover': { bgcolor: isActive ? 'rgba(255,0,255,0.12)' : 'rgba(255,0,255,0.04)' },
                              transition: 'all 0.15s ease',
                            }}>
                            <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: dotColor, flexShrink: 0,
                              boxShadow: `0 0 6px ${dotColor}` }} />
                            <Typography sx={{ fontSize: 11.5, color: isActive ? '#e0e0ff' : '#6a6a8a', whiteSpace: 'nowrap', fontWeight: isActive ? 500 : 400,
                              fontFamily: '"SF Mono","SFMono-Regular",Consolas,monospace',
                            }}>
                              {tab.name}
                            </Typography>
                            <CloseIcon sx={{ fontSize: 12, color: isActive ? '#6a6a8a' : '#4a4a5a', ml: 0.3, cursor: 'pointer', borderRadius: '3px',
                              '&:hover': { bgcolor: 'rgba(255,0,0,0.2)', color: '#ff3355' }, transition: 'all 0.12s ease',
                            }}
                              onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleCloseFile(tab.id); }} />
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>
                  {/* 编辑器内容 */}
                  {(() => {
                    const activeTab = openFiles.find((t) => t.id === activeFileId);
                    if (!activeTab) return null;
                    return (
                      <Box sx={{ flex: 1, minHeight: 0 }}>
                        <FileEditor filePath={activeTab.path} fileName={activeTab.name}
                          onClose={() => handleCloseFile(activeTab.id)} onFileChanged={() => refreshAllWorkspaces()} />
                      </Box>
                    );
                  })()}
                </Box>
              )}
              {/* AIChat（有文件时隐藏） */}
              {openFiles.length === 0 && (
                <Box className="flex-1" sx={{ minHeight: 0, overflow: 'hidden' }}>
                  <AIChat messages={messages} onSend={handleSend} selectedModel={activeConfig}
                    isThinkingMode={isThinkingMode} onThinkingModeChange={setIsThinkingMode}
                    isAiResponding={isAiResponding} onStop={() => abortControllerRef.current?.abort()}
                    activeSkillIds={activeSkillIds} onRemoveSkill={(id) => setActiveSkillIds((prev) => prev.filter((i) => i !== id))}
                    onToggleSkill={handleToggleSkill} showWelcome={messages.length === 0}
                    welcomeContent={<WelcomePage onExampleClick={(text) => setFillText(text)} />}
                    fillText={fillText} onFillConsumed={() => setFillText('')}
                    activeToolNames={activeToolNames} onToggleTool={handleToggleTool}
                    onRemoveTool={(name) => setActiveToolNames((prev) => prev.filter((n) => n !== name))}
                    placeholder={activeConfig ? `向 ${activeConfig.name} 发送消息，@调用工具，Enter 发送...` : '输入消息，@调用工具，Enter 发送...'} />
                </Box>
              )}
            </Box>
          )}
        </Box>
      </Box>

      {/* ===== 新建项目对话框 ===== */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>新建项目</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            label="项目名称"
            value={newProject.name}
            onChange={(e) =>
              setNewProject({ ...newProject, name: e.target.value })
            }
            placeholder="例如：电商平台后端"
            sx={{ mb: 2.5 }}
            autoFocus
          />
          <TextField
            fullWidth
            label="项目描述"
            value={newProject.description}
            onChange={(e) =>
              setNewProject({ ...newProject, description: e.target.value })
            }
            placeholder="简要描述项目目标与功能"
            multiline
            rows={2}
            sx={{ mb: 2.5 }}
          />
          <TextField
            fullWidth
            label="技术栈"
            value={newProject.techStack}
            onChange={(e) =>
              setNewProject({ ...newProject, techStack: e.target.value })
            }
            placeholder="用逗号分隔，例如：Go, Gin, PostgreSQL"
            helperText="用逗号分隔多个技术标签"
          />
          {/* 预选常见技术栈 */}
          <Box className="flex flex-wrap gap-1 mt-2">
            {['Go', 'Python', 'Java', 'React', 'TypeScript', 'Node.js'].map(
              (tech) => (
                <Chip
                  key={tech}
                  label={tech}
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    const current: string[] = newProject.techStack
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (!current.includes(tech)) {
                      setNewProject({
                        ...newProject,
                        techStack: [...current, tech].join(', '),
                      });
                    }
                  }}
                  sx={{
                    height: 24,
                    fontSize: 11,
                    borderColor: '#d0d0d0',
                    '&:hover': {
                      borderColor: '#0078d4',
                      bgcolor: '#f0f7ff',
                    },
                  }}
                />
              )
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDialogOpen(false)} color="inherit">
            取消
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateProject}
            disabled={!newProject.name.trim()}
          >
            创建项目
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===== 新对话确认弹窗 ===== */}
      <Dialog
        open={confirmNewChatOpen}
        onClose={() => setConfirmNewChatOpen(false)}
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>开启新对话</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 14, color: '#555' }}>
            {messages.length > 0
              ? '当前对话将保存到历史记录，然后开启新对话。'
              : '确定要开启一个新对话吗？'}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmNewChatOpen(false)} color="inherit">
            取消
          </Button>
          <Button
            variant="contained"
            onClick={handleNewChat}
          >
            确认
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===== 历史对话弹窗 ===== */}
      <Dialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>历史对话</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {chatHistory.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography sx={{ fontSize: 13, color: '#999' }}>
                暂无历史对话
              </Typography>
            </Box>
          ) : (
            chatHistory.map((item, index) => {
              const msgCount = item.messages.length;
              const userCount = item.messages.filter(m => m.role === 'user').length;
              return (
                <Box
                  key={item.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    p: 1.5,
                    mb: 0.5,
                    borderRadius: 1,
                    border: '1px solid #e8e8e8',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: '#f5f8ff', borderColor: '#0078d4' },
                  }}
                  onClick={() => handleLoadFromHistory(item)}
                >
                  <HistoryIcon sx={{ fontSize: 18, color: '#666', flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 500, mb: 0.25 }}>
                      {item.summary}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: '#999' }}>
                      对话 #{index + 1} · {formatDateTime(item.createdAt)} · {userCount} 条消息
                    </Typography>
                  </Box>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteHistoryItem(item.id);
                    }}
                    sx={{ color: '#e53935', width: 28, height: 28, flexShrink: 0 }}
                    title="删除"
                  >
                    <DeleteIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>
              );
            })
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setHistoryOpen(false)} color="inherit">
            关闭
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DashboardPage;
