// ===== 核心数据类型 =====

/** 已安装的技能 */
export interface Skill {
  id: string;
  name: string;
  description: string;
  /** 技能指令（SKILL.md 内容） */
  instructions: string;
  /** 安装时间戳 */
  installedAt: number;
  /** 原始文件名 */
  filename: string;
}

/** LLM 模型配置 */
export interface LLMConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  isActive: boolean;
}

/** 聊天消息 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  /** 深度思考的推理过程（流式逐步填充） */
  thinking?: string;
}

/** 项目 */
export interface Project {
  id: string;
  name: string;
  techStack: string[];
  lastModified: string;
  description: string;
}

/** 对话会话（持久化单元） */
export interface ChatSession {
  sessionId: string;
  messages: ChatMessage[];
  updatedAt: number;
}

/** LLM Context 状态 shape */
export interface LLMState {
  configs: LLMConfig[];
  activeId: string | null;
}

/** LLM Context 暴露的值 */
export interface LLMContextValue {
  state: LLMState;
  activeConfig: LLMConfig | null;
  hasConfig: boolean;
  addConfig: (config: Omit<LLMConfig, 'id' | 'isActive'>) => void;
  updateConfig: (id: string, config: Omit<LLMConfig, 'id' | 'isActive'>) => void;
  deleteConfig: (id: string) => void;
  setActive: (id: string) => void;
  setConfigs: (configs: LLMConfig[]) => void;
}

/** 工作空间 */
export interface Workspace {
  id: string;
  path: string;
  name: string;
  expanded: boolean;
  dirStack: string[];
  entries: FileEntry[];
  /** 展开的文件夹路径 → 子文件列表（null=尚未加载） */
  expandedDirs: Record<string, FileEntry[] | null>;
}

/** 文件条目 */
export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
}
