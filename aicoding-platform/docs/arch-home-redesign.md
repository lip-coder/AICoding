# 首页 AI 对话式改版 — 增量架构设计

---

| 字段 | 内容 |
|------|------|
| **文档类型** | 增量架构设计 + 任务分解 |
| **关联 PRD** | `docs/prd-home-redesign.md` |
| **架构师** | Bob |
| **创建日期** | 2026-06-26 |
| **影响范围** | `App.tsx`、`DashboardPage.tsx`、`AIChat.tsx`、`SettingsPage.tsx`、`main.tsx` |

---

## Part A：系统设计

### 1. 增量实现方案

#### 1.1 核心设计思路

本次改版的核心逻辑：**DashboardPage 从「项目卡片网格」转变为「AI 对话主界面 + 辅助项目侧边栏」**。

关键设计约束：
- **原地改造** `DashboardPage.tsx`（不新建 HomePage），路由 `/dashboard` → `/`
- **全局 LLM 状态**通过 React Context 提升，打破 SettingsPage ↔ HomePage 之间的状态孤岛
- **AIChat 组件**小幅改造：移除内部 topBar、暴露回调、接收外部模型选择
- **对话持久化**到 localStorage，按项目 ID 隔离

#### 1.2 技术难点与方案

| 难点 | 方案 |
|------|------|
| **LLM 配置跨页面共享** | 新建 `LLMContext`，在 `App.tsx` 顶层注入，通过 `useLocalStorage` 双向同步 |
| **SettingsPage 写入 → HomePage 即时感知** | Context 的 `setConfigs` 同时写入 localStorage，订阅同一 Context 的组件自动重渲染 |
| **AIChat 从嵌入式升级为全页独立** | 移除 AIChat 内部 header，通过 props 接收 `selectedModel` + `onSend(modelId, content)` 回调 |
| **侧边栏折叠状态持久化** | `useLocalStorage('sidebar-collapsed', false)` hook，组件挂载时读取 |
| **模型未配置时的 UX** | 组件层判断 `context.activeConfig === null` → 渲染 `OnboardingGuide` 引导卡片 |
| **对话历史按项目隔离** | localStorage key 策略：`chat-history-{projectId}`，当前首页无选中项目时 key 为 `chat-history-home` |

#### 1.3 框架与库选择

| 用途 | 选择 | 理由 |
|------|------|------|
| UI 框架 | React 18 + MUI v5 | 现有技术栈，无需新增依赖 |
| 路由 | react-router-dom v6 | 现有技术栈 |
| 状态管理 | React Context + useReducer | 轻量、无额外依赖，适合 LLM 配置这种全局但简单的状态 |
| 持久化 | 自定义 `useLocalStorage` hook | 简单可靠，无依赖 |
| 样式 | MUI sx prop + Tailwind CSS | 现有技术栈 |

**依赖包变更：无新增**。所有功能基于现有 `package.json` 依赖即可实现。

---

### 2. 文件变更清单

#### 2.1 新增文件

| # | 相对路径 | 用途 |
|---|---------|------|
| 1 | `src/types/index.ts` | 共享类型定义（LLMConfig, ChatMessage, Project, ChatSession） |
| 2 | `src/contexts/LLMContext.tsx` | 全局 LLM 配置 Context（Provider + useContext hook） |
| 3 | `src/hooks/useLocalStorage.ts` | 通用 localStorage 持久化 hook |
| 4 | `src/components/ProjectSidebar/ProjectSidebar.tsx` | 可折叠项目侧边栏 |
| 5 | `src/components/ModelSelector/ModelSelector.tsx` | 模型选择下拉按钮 |
| 6 | `src/components/OnboardingGuide/OnboardingGuide.tsx` | 未配置模型时的引导卡片 |

#### 2.2 修改文件

| # | 相对路径 | 变更类型 | 变更摘要 |
|---|---------|---------|---------|
| 7 | `src/main.tsx` | 修改 | 包裹 `LLMProvider`（在 BrowserRouter 内侧、App 外侧） |
| 8 | `src/App.tsx` | 修改 | 路由 `/dashboard` → `/`（指向 DashboardPage）；根路由 `/` 改为 DashboardPage 而非 Navigate；`LLMProvider` 移至 main.tsx 层 |
| 9 | `src/pages/DashboardPage.tsx` | 重构 | 整体替换：项目网格 → AI对话区 + 左侧 ProjectSidebar + 精简顶栏 |
| 10 | `src/components/AIChat/AIChat.tsx` | 修改 | 移除内部 topBar header；新增 props：`selectedModel`、`onSend`、`messages`（受控模式）、`setMessages`；移除 mock 数据初始化 |
| 11 | `src/pages/SettingsPage.tsx` | 修改 | 接入 `LLMContext`：`useLLMContext()` 替代本地 `useState(configs)`；增删激活操作通过 Context dispatch |

#### 2.3 删除文件

无。`DashboardPage.tsx` 原地改造，不新建 HomePage，不删除任何现有文件。

---

### 3. 数据结构和接口

#### 3.1 共享类型（`src/types/index.ts`）

```typescript
// ===== 核心数据类型 =====

/** LLM 模型配置 */
interface LLMConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  isActive: boolean;
}

/** 聊天消息 */
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

/** 项目 */
interface Project {
  id: string;
  name: string;
  techStack: string[];
  lastModified: string;
  description: string;
}

/** 对话会话（持久化单元） */
interface ChatSession {
  sessionId: string;       // 'home' | `project-${projectId}`
  messages: ChatMessage[];
  updatedAt: number;       // Date.now() timestamp
}

/** LLM Context 状态 shape */
interface LLMState {
  configs: LLMConfig[];
  activeId: string | null;  // 当前激活的 config.id
}

/** LLM Context 暴露的值 */
interface LLMContextValue {
  state: LLMState;
  activeConfig: LLMConfig | null;  // 派生值：当前激活的配置对象
  hasConfig: boolean;              // 派生值：是否有至少一个配置
  addConfig: (config: Omit<LLMConfig, 'id' | 'isActive'>) => void;
  deleteConfig: (id: string) => void;
  setActive: (id: string) => void;
  setConfigs: (configs: LLMConfig[]) => void;
}
```

#### 3.2 类图（Mermaid）

```mermaid
classDiagram
    class LLMConfig {
        +string id
        +string name
        +string baseUrl
        +string apiKey
        +boolean isActive
    }

    class ChatMessage {
        +string id
        +string role
        +string content
        +string timestamp
    }

    class ChatSession {
        +string sessionId
        +ChatMessage[] messages
        +number updatedAt
    }

    class Project {
        +string id
        +string name
        +string[] techStack
        +string lastModified
        +string description
    }

    class LLMState {
        +LLMConfig[] configs
        +string | null activeId
    }

    class LLMContextValue {
        +LLMState state
        +LLMConfig | null activeConfig
        +boolean hasConfig
        +addConfig(config) void
        +deleteConfig(id) void
        +setActive(id) void
        +setConfigs(configs) void
    }

    class LLMProvider {
        -LLMState state
        +LLMContextValue value
    }

    class AIChat {
        -ChatMessage[] messages
        -string input
        +LLMConfig selectedModel
        +sendMessage(content, modelId) void
    }

    class ModelSelector {
        +LLMConfig activeConfig
        +LLMConfig[] configs
        +onSelect(id) void
        +onConfigClick() void
    }

    class ProjectSidebar {
        -boolean collapsed
        -Project[] projects
        +onToggle() void
        +onSelectProject(id) void
        +onNewProject() void
    }

    class OnboardingGuide {
        +onGoToSettings() void
    }

    class DashboardPage {
        -boolean sidebarCollapsed
        +LLMContextValue llmContext
        +handleSend() void
        +handleToggleSidebar() void
    }

    class SettingsPage {
        +LLMContextValue llmContext
        +handleAddConfig() void
        +handleDeleteConfig() void
        +handleSetActive() void
    }

    LLMContextValue --> LLMState
    LLMState --> LLMConfig
    ChatSession --> ChatMessage
    LLMProvider --> LLMContextValue
    DashboardPage --> AIChat
    DashboardPage --> ModelSelector
    DashboardPage --> ProjectSidebar
    DashboardPage --> OnboardingGuide
    DashboardPage --> LLMContextValue
    SettingsPage --> LLMContextValue
    AIChat --> ChatMessage
    ModelSelector --> LLMConfig
    ProjectSidebar --> Project
```

---

### 4. 程序调用流

#### 4.1 初始化流程

```mermaid
sequenceDiagram
    participant main as main.tsx
    participant App as App.tsx
    participant LP as LLMProvider
    participant LS as localStorage
    participant DP as DashboardPage

    main->>App: 渲染 <App />
    App->>LP: useLocalStorage('llm-configs', defaults)
    LP->>LS: getItem('llm-configs')
    LS-->>LP: configs JSON | null
    LP->>LP: 初始化 state: {configs, activeId}
    LP-->>App: Provider value ready
    App->>DP: React Router → route "/" → <DashboardPage />
    DP->>LP: useLLMContext()
    LP-->>DP: {activeConfig, hasConfig, setActive, ...}
```

#### 4.2 模型切换流程

```mermaid
sequenceDiagram
    participant DP as DashboardPage
    participant MS as ModelSelector
    participant LC as LLMContext
    participant LS as localStorage

    MS->>MS: 用户点击下拉按钮
    MS->>LC: 读取 configs 列表
    LC-->>MS: configs[]
    MS->>MS: 渲染下拉菜单项
    MS->>MS: 用户点击 "DeepSeek V3"
    MS->>LC: setActive('config-id-2')
    LC->>LC: 更新 state: activeId = 'config-id-2'
    LC->>LS: setItem('llm-configs', newConfigs)
    LC-->>DP: Context 变更 → 重渲染
    DP->>MS: activeConfig 更新为 DeepSeek V3
    MS->>MS: 按钮文字更新
```

#### 4.3 发送消息流程

```mermaid
sequenceDiagram
    participant DP as DashboardPage
    participant AC as AIChat
    participant LS as localStorage

    AC->>AC: 用户输入消息，按 Enter
    AC->>DP: onSend(content, activeConfig.id)
    DP->>DP: 构造 userMessage
    DP->>DP: 追加到 messages[]
    DP->>AC: setMessages(updated)
    DP->>LS: setItem('chat-home', session)
    Note over DP: 异步调用 AI API (future)
    DP->>DP: 构造 assistantMessage (mock/simulated)
    DP->>DP: 追加到 messages[]
    DP->>LS: setItem('chat-home', session)
    DP->>AC: setMessages(updated)
```

#### 4.4 侧边栏折叠流程

```mermaid
sequenceDiagram
    participant DP as DashboardPage
    participant PS as ProjectSidebar
    participant LS as localStorage
    participant AC as AIChat

    PS->>PS: 用户点击折叠/展开按钮
    PS->>DP: onToggleSidebar()
    DP->>DP: setSidebarCollapsed(prev => !prev)
    DP->>LS: setItem('sidebar-collapsed', newValue)
    DP->>DP: 布局切换：260px ↔ 48px
    AC->>AC: 消息区宽度自适应
```

#### 4.5 配置模型 → 首页联动

```mermaid
sequenceDiagram
    participant SP as SettingsPage
    participant LC as LLMContext
    participant LS as localStorage
    participant DP as DashboardPage

    SP->>SP: 用户添加新模型并激活
    SP->>LC: addConfig({name, baseUrl, apiKey})
    LC->>LC: 更新 state.configs，设置 activeId
    LC->>LS: setItem('llm-configs', newConfigs)
    SP->>SP: 用户点击返回
    SP->>SP: navigate('/')
    Note over DP: DashboardPage 挂载
    DP->>LC: useLLMContext()
    LC-->>DP: activeConfig !== null, hasConfig = true
    DP->>DP: 条件渲染：隐藏 OnboardingGuide，显示 AIChat
```

---

### 5. 路由变更方案

```
变更前：
  /login              → LoginPage
  /dashboard          → DashboardPage（项目网格）
  /project/:id/code   → CodeWorkspace
  /project/:id/design → DesignEditor
  /settings           → SettingsPage
  /                   → Navigate redirect to /login
  *                   → Navigate redirect to /login

变更后：
  /login              → LoginPage
  /                   → DashboardPage（AI 对话首页）          ← 变更
  /dashboard          → Navigate redirect to /               ← 新增重定向
  /project/:id/code   → CodeWorkspace（不变）
  /project/:id/design → DesignEditor（不变）
  /settings           → SettingsPage（不变）
  *                   → Navigate redirect to /login（不变）
```

同时需要在 `LoginPage.tsx` 中将登录成功后的跳转从 `/dashboard` 改为 `/`。

---

### 6. Anything UNCLEAR

| # | 不确定项 | 假设 |
|---|---------|------|
| 1 | **AI API 真实调用逻辑** | 当前 AIChat 仅为 mock 延时响应。本次改版不引入真实 API 调用，保持 mock 结构，仅将 `sendMessage` 逻辑从 AIChat 内部提升到 DashboardPage 层，为后续接入真实 API 预留接口 |
| 2 | **DashboardPage 旧代码保留策略** | 假设 `handleCreateProject`、`handleOpenProject`、`NewProjectDialog` 等逻辑保留在 DashboardPage 中，不抽取独立 hook（PRD 提到 `useProjects` hook 但 Q1 确认为原地改造） |
| 3 | **项目数据源** | 假设当前 `mockProjects` 数组继续作为项目数据源，不涉及后端 API |
| 4 | **登录页跳转** | 假设 `LoginPage.tsx` 中的 `/dashboard` 跳转需要同步修改为 `/`，由工程师一并处理 |

---

## Part B：任务分解

### 6. 所需依赖包

```
无新增依赖。所有功能基于现有 package.json 实现：
  - react@^18.3.1
  - react-dom@^18.3.1
  - react-router-dom@^6.26.2
  - @mui/material@^5.16.7
  - @mui/icons-material@^5.16.7
```

---

### 7. 任务列表（按依赖排序）

---

#### T01：基础设施层 — 共享类型 + LLMContext + useLocalStorage

| 属性 | 内容 |
|------|------|
| **任务 ID** | T01 |
| **任务名称** | 基础设施层：共享类型、LLMContext、useLocalStorage hook |
| **源文件** | 新增 `src/types/index.ts`、`src/contexts/LLMContext.tsx`、`src/hooks/useLocalStorage.ts`；修改 `src/main.tsx`（包裹 LLMProvider） |
| **依赖** | 无 |
| **优先级** | P0 |

**详细工作**：

1. **`src/types/index.ts`** — 从各组件提取共享类型定义：
   - `LLMConfig`（从 SettingsPage 提取）
   - `ChatMessage`（从 AIChat 提取）
   - `Project`（从 DashboardPage 提取）
   - 新增 `ChatSession`、`LLMState`、`LLMContextValue`

2. **`src/hooks/useLocalStorage.ts`** — 泛型 hook：
   - `useLocalStorage<T>(key: string, initialValue: T): [T, (val: T) => void]`
   - 读取：`JSON.parse(localStorage.getItem(key)) ?? initialValue`
   - 写入：`localStorage.setItem(key, JSON.stringify(value))`
   - 初始化时从 localStorage 读取，setter 同时写内存和 localStorage

3. **`src/contexts/LLMContext.tsx`** — 全局 LLM 状态：
   - 使用 `useLocalStorage<LLMConfig[]>('llm-configs', [])` 持久化配置列表
   - 维护 `activeId` 状态
   - 派生 `activeConfig`（当前激活的完整配置对象）
   - 派生 `hasConfig`（configs.length > 0）
   - 暴露 `addConfig`、`deleteConfig`、`setActive`、`setConfigs` 方法
   - `addConfig` 时若列表由空变非空，自动 `setActive` 到新增项

4. **`src/main.tsx`** — 在 `<BrowserRouter>` 内侧包裹 `<LLMProvider>`：
   ```
   BrowserRouter → LLMProvider → App
   ```

---

#### T02：新 UI 组件 — ModelSelector + OnboardingGuide + ProjectSidebar

| 属性 | 内容 |
|------|------|
| **任务 ID** | T02 |
| **任务名称** | 新 UI 组件：ModelSelector、OnboardingGuide、ProjectSidebar |
| **源文件** | 新增 `src/components/ModelSelector/ModelSelector.tsx`、`src/components/OnboardingGuide/OnboardingGuide.tsx`、`src/components/ProjectSidebar/ProjectSidebar.tsx` |
| **依赖** | T01（依赖 `LLMContext`、`useLocalStorage`、共享类型） |
| **优先级** | P0（ModelSelector、OnboardingGuide） / P1（ProjectSidebar） |

**详细工作**：

1. **`ModelSelector.tsx`** — 模型选择下拉按钮：
   - Props：无（直接从 `useLLMContext()` 读取）
   - 展示：`<Button>` 显示当前激活模型名；未配置时显示「请配置模型」
   - 下拉菜单 `<Menu>`：
     - 遍历 `configs` 列表，每项显示名称 + 激活标记（●）
     - 点击某模型 → 调用 `setActive(config.id)`
     - 分隔线 `Divider`
     - 「⚙️ 配置更多…」项 → `navigate('/settings')`
   - 未配置模型时：点击按钮直接 `navigate('/settings')`

2. **`OnboardingGuide.tsx`** — 无模型引导卡片：
   - Props：`onGoToSettings: () => void`
   - 居中展示：图标 + 标题「开始 AI 对话」+ 描述文字 + 按钮「配置 AI 模型」
   - 视觉：Card 居中，虚线边框，浅色背景

3. **`ProjectSidebar.tsx`** — 可折叠项目侧边栏：
   - Props：`projects: Project[]`、`collapsed: boolean`、`onToggle: () => void`、`onSelectProject: (id: string) => void`、`onNewProject: () => void`
   - 展开态（260px）：顶部标题栏「📁 项目」+ 折叠按钮 ◀；中部项目列表（内部滚动 `overflow-y: auto`）；底部固定「+ 新建项目」按钮
   - 折叠态（48px）：顶部仅有展开按钮 ▶；中间图标列表（每个项目显示首字图标 + hover tooltip）；底部「+」按钮
   - 空项目状态：显示引导文字「暂无项目」

---

#### T03：AIChat 组件改造

| 属性 | 内容 |
|------|------|
| **任务 ID** | T03 |
| **任务名称** | AIChat 组件改造：移除 topBar、支持受控模式、暴露回调 |
| **源文件** | 修改 `src/components/AIChat/AIChat.tsx` |
| **依赖** | T01（依赖共享类型 `ChatMessage`、`LLMConfig`） |
| **优先级** | P0 |

**详细工作**：

1. **移除内部 Header**（第 98-110 行）：删除 "AI 对话" 标题栏及 `SparkIcon`
2. **Props 变更**：
   ```typescript
   // 新增 Props
   interface AIChatProps {
     messages: ChatMessage[];           // 受控：消息列表
     onMessagesChange: (messages: ChatMessage[]) => void;  // 回调
     selectedModel: LLMConfig | null;   // 当前激活模型
     placeholder?: string;              // 输入框占位文字
   }
   ```
3. **移除内部 mock 数据**：删除 `mockConversation` 数组，`messages` 完全由父组件传入
4. **handleSend 重构**：
   - 构造 `userMessage` 后调用 `onMessagesChange([...messages, userMessage])` 而非 `setMessages`
   - 移除内部 `setTimeout` 模拟 AI 响应（由父组件 DashboardPage 处理）
5. **输入框区域**：底部保持原样（TextField + Send IconButton），输入逻辑不变

---

#### T04：DashboardPage 重构 — 新布局 + 业务逻辑

| 属性 | 内容 |
|------|------|
| **任务 ID** | T04 |
| **任务名称** | DashboardPage 重构：新页面布局 + AI 对话业务逻辑 |
| **源文件** | 修改 `src/pages/DashboardPage.tsx` |
| **依赖** | T01、T02、T03（依赖 LLMContext、三个新组件、改造后的 AIChat） |
| **优先级** | P0 |

**详细工作**：

1. **精简顶栏**（替换现有 AppBar）：
   - 左侧：Logo 图标 + "AIcoding" 文字（home link）
   - 右侧：设置图标按钮 + 用户头像（点击弹出退出登录）
   - 移除：新建项目按钮、MoreIcon 菜单、首页标题「我的项目」
   - 高度：48px

2. **主体布局**（替换项目网格）：
   ```
   flex-row: ProjectSidebar | AIChat 区域
   ```
   - 左侧：`<ProjectSidebar />`
   - 右侧：条件渲染
     - `hasConfig === false` → `<OnboardingGuide />`
     - `hasConfig === true` → `<Box>` 包含消息列表 + ModelSelector + AIChat 输入区

3. **对话逻辑**（DashboardPage 层管理）：
   - 状态：`messages: ChatMessage[]`，使用 `useLocalStorage('chat-home', [])` 持久化
   - `handleSend(content, modelId)`：构造 userMessage → 追加 → 写 localStorage → 异步构造 assistantMessage（mock）
   - 条件渲染：有消息时显示 AIChat，无消息时显示欢迎语

4. **ModelSelector 集成**：在 AIChat 输入框上方放置 `<ModelSelector />`

5. **保留功能**：
   - 新建项目 Dialog（`Dialog` 组件保留）
   - 项目列表数据（`mockProjects` 保留，传给 ProjectSidebar）
   - 退出登录逻辑

6. **移除内容**：
   - 项目卡片网格（第 267-346 行）
   - 空状态卡片（第 241-266 行）
   - 页面标题「我的项目」（第 231-238 行）
   - 旧版顶栏新建按钮（第 187-198 行）

---

#### T05：集成与路由 — App.tsx + SettingsPage + LoginPage 联动

| 属性 | 内容 |
|------|------|
| **任务 ID** | T05 |
| **任务名称** | 集成层：路由变更、SettingsPage 接入 LLMContext、LoginPage 跳转修正 |
| **源文件** | 修改 `src/App.tsx`、`src/pages/SettingsPage.tsx`、`src/pages/LoginPage.tsx`（如需） |
| **依赖** | T01、T04（DashboardPage 已重构完后才能接入路由 `"/"`） |
| **优先级** | P0 |

**详细工作**：

1. **`src/App.tsx` 路由变更**：
   ```typescript
   // 变更前
   <Route path="/dashboard" element={<DashboardPage />} />
   <Route path="/" element={<Navigate to="/login" replace />} />
   
   // 变更后
   <Route path="/" element={<DashboardPage />} />
   <Route path="/dashboard" element={<Navigate to="/" replace />} />
   ```
   - 注意：LLMProvider 已在 main.tsx 中包裹（T01），App.tsx 中无需重复

2. **`src/pages/SettingsPage.tsx` 接入 LLMContext**：
   - 将本地 `useState<LLMConfig[]>` 替换为 `useLLMContext()`
   - `configs` → `state.configs`
   - `handleAddConfig` → `addConfig(...)`
   - `handleDeleteConfig` → `deleteConfig(id)`
   - `handleSetActive` → `setActive(id)`
   - 移除本地 state 初始化中的 mock 数据（现已由 LLMContext 管理）
   - 从 `src/types` 导入 `LLMConfig` 替代本地 interface

3. **`src/pages/LoginPage.tsx` 跳转修正**：
   - 检查登录成功后的 `navigate()` 调用
   - 若为 `navigate('/dashboard')` → 改为 `navigate('/')`

4. **全局验证**：
   - 验证：SettingsPage 添加模型 → 返回首页 → ModelSelector 显示新模型
   - 验证：ModelSelector 切换模型 → 下拉按钮文字即时更新
   - 验证：侧边栏折叠 → 刷新 → 状态保持
   - 验证：对话发送 → 刷新 → 历史消息保留
   - 验证：未配置模型 → 首页显示 OnboardingGuide → 点击跳转 SettingsPage

---

### 8. 共享约定（跨文件约束）

```
1. 类型导入：所有共享类型（LLMConfig, ChatMessage, Project, ChatSession）
   统一从 'src/types' 导入，各组件不再本地定义同名 interface

2. LLM 状态读写：所有 LLM 配置的增删改查必须通过 LLMContext，
   禁止直接从 localStorage 读写 llm-configs key

3. localStorage key 命名规范：
   - llm-configs           → LLMConfig[]
   - chat-home             → ChatSession（首页对话）
   - chat-project-{id}     → ChatSession（项目对话，预留）
   - sidebar-collapsed     → boolean

4. 对话消息格式：
   - id: Date.now().toString()
   - timestamp: HH:MM 格式（zh-CN locale）

5. 模型选择 UI 约定：
   - 有激活模型 → 按钮显示模型名 + ▼ 图标
   - 无配置 → 按钮显示「请配置模型」，点击跳转 /settings
   - 有配置但无激活 → 自动激活第一个

6. 侧边栏约定：
   - 默认展开（260px）
   - 折叠态宽度 48px
   - 过渡动画 200ms ease
   - 项目列表内部滚动，新建按钮固定底部

7. 路由约定：
   - / → DashboardPage（AI 对话首页）
   - /dashboard → 301 重定向到 /
   - 登录成功后跳转 /
```

---

### 9. 任务依赖图

```mermaid
graph TD
    T01["T01: 基础设施层<br/>types / LLMContext / useLocalStorage<br/>+ main.tsx 包裹 Provider"]
    T02["T02: 新 UI 组件<br/>ModelSelector / OnboardingGuide<br/>/ ProjectSidebar"]
    T03["T03: AIChat 改造<br/>移除 topBar / 受控模式<br/>/ 暴露回调"]
    T04["T04: DashboardPage 重构<br/>新布局 + AI 对话逻辑<br/>+ 组件集成"]
    T05["T05: 集成与路由<br/>App.tsx 路由 / SettingsPage<br/>接入 Context / LoginPage 修正"]

    T01 --> T02
    T01 --> T03
    T02 --> T04
    T03 --> T04
    T04 --> T05
```

---

## Part C：组件树变更

### 变更前

```
App (ThemeProvider)
└── Routes
    ├── /login → LoginPage
    ├── /dashboard → DashboardPage
    │   ├── AppBar (Logo + 新建 + 设置 + 更多)
    │   ├── 页面标题「我的项目」
    │   └── 项目卡片 Grid
    ├── /project/:id/code → CodeWorkspace
    │   └── (包含 AIChat 侧边栏嵌入)
    ├── /project/:id/design → DesignEditor
    └── /settings → SettingsPage
        └── AppBar + 配置表 + 预设
```

### 变更后

```
main.tsx
└── BrowserRouter
    └── LLMProvider (NEW)
        └── App (ThemeProvider)
            └── Routes
                ├── / → DashboardPage (REFACTORED)
                │   ├── 精简顶栏 (Logo + 设置 + 头像)
                │   ├── ProjectSidebar (NEW, 260px/48px)
                │   └── 右侧区域
                │       ├── [hasConfig=false] → OnboardingGuide (NEW)
                │       └── [hasConfig=true] → AIChat 区域
                │           ├── 消息列表
                │           ├── ModelSelector (NEW)
                │           └── 输入框
                ├── /dashboard → Redirect to /
                ├── /project/:id/code → CodeWorkspace (UNCHANGED)
                ├── /project/:id/design → DesignEditor (UNCHANGED)
                └── /settings → SettingsPage (MODIFIED)
                    └── 接入 LLMContext，读写全局状态
```

---

> **文档结束** — 提交给工程师进行增量实现。如有架构层面的问题，由架构师解答。
