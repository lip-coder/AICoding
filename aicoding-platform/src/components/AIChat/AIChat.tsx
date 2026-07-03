import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  IconButton,
  Paper,
  Menu,
  MenuItem,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  InputAdornment,
  Chip,
  List,
  ListItem,
  ListItemText,
  Popper,
} from '@mui/material';
import {
  Send as SendIcon,
  Stop as StopIcon,
  AttachFile as AttachFileIcon,
  Mic as MicIcon,
  Settings as SettingsIcon,
  Check as CheckIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Visibility,
  VisibilityOff,
  KeyboardArrowDown as KeyboardArrowDownIcon,
} from '@mui/icons-material';
import { useLLMContext } from '../../contexts/LLMContext';
import MarkdownWithPreview from '../MarkdownWithPreview/MarkdownWithPreview';
import SkillPanel from '../SkillPanel/SkillPanel';
import { getSkillById } from '../../services/skills';
import { getTools } from '../../tools/registry';
import type { ChatMessage, LLMConfig, Skill } from '../../types';
import type { ToolDefinition } from '../../tools/types';

export interface AIChatProps {
  /** 受控：消息列表 */
  messages: ChatMessage[];
  /** 用户发送消息时触发，父组件在此处理消息追加和 AI 响应 */
  onSend: (content: string) => void;
  /** 当前激活的模型配置（用于展示上下文中模型信息） */
  selectedModel: LLMConfig | null;
  /** 输入框占位文字 */
  placeholder?: string;
  /** 是否开启深度思考模式 */
  isThinkingMode?: boolean;
  /** 深度思考模式切换 */
  onThinkingModeChange?: (enabled: boolean) => void;
  /** AI 是否正在响应中 */
  isAiResponding?: boolean;
  /** 停止当前 AI 响应 */
  onStop?: () => void;
  /** 当前激活的技能 ID 列表（多选，由父组件管理） */
  activeSkillIds?: string[];
  /** 取消激活某个技能 */
  onRemoveSkill?: (id: string) => void;
  /** 切换技能激活（内部传给 SkillPanel） */
  onToggleSkill?: (id: string) => void;
  /** 是否显示欢迎页（消息为空时） */
  showWelcome?: boolean;
  /** 欢迎页内容（自定义） */
  welcomeContent?: React.ReactNode;
  /** 外部传入文本填入输入框（非空时触发，触发后置空） */
  fillText?: string;
  /** fillText 消费后的回调 */
  onFillConsumed?: () => void;
  /** @工具激活的工具列表 */
  activeToolNames?: string[];
  /** 切换工具激活 */
  onToggleTool?: (name: string) => void;
  /** 移除工具 */
  onRemoveTool?: (name: string) => void;
}

const referencePresets = [
  { name: 'GPT-4o', baseUrl: 'https://api.openai.com/v1', provider: 'OpenAI' },
  { name: 'GPT-4o-mini', baseUrl: 'https://api.openai.com/v1', provider: 'OpenAI' },
  { name: 'Claude 3.5 Sonnet', baseUrl: 'https://api.anthropic.com/v1', provider: 'Anthropic' },
  { name: 'DeepSeek V3', baseUrl: 'https://api.deepseek.com/v1', provider: 'DeepSeek' },
  { name: 'Qwen 2.5', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', provider: 'Alibaba' },
  { name: 'GLM-4', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', provider: 'Zhipu AI' },
];

const AIChat: React.FC<AIChatProps> = ({
  messages,
  onSend,
  selectedModel: _selectedModel,
  isThinkingMode = false,
  onThinkingModeChange,
  placeholder = '输入消息，Enter 发送，Shift+Enter 换行，/使用技能，@添加上下文，支持图片粘贴',
  isAiResponding = false,
  onStop,
  activeSkillIds = [],
  onRemoveSkill,
  onToggleSkill,
  showWelcome = false,
  welcomeContent,
  fillText,
  onFillConsumed,
  activeToolNames = [],
  onToggleTool,
  onRemoveTool,
}) => {
  // 从 ID 列表解析技能详情
  const activeSkills: Skill[] = activeSkillIds
    .map((id) => getSkillById(id))
    .filter((s): s is Skill => s !== null);

  // 可用工具列表
  const allTools: ToolDefinition[] = getTools();

  const [input, setInput] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  // 深度思考折叠状态：记录每个消息的 thinking 区是否展开
  const [thinkingExpanded, setThinkingExpanded] = useState<Record<string, boolean>>({});

  // Model dropdown menu state
  const [modelMenuAnchorEl, setModelMenuAnchorEl] = useState<null | HTMLElement>(null);
  const modelMenuOpen: boolean = Boolean(modelMenuAnchorEl);

  // Config dialog state
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [addFormExpanded, setAddFormExpanded] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [newConfig, setNewConfig] = useState<{ name: string; baseUrl: string; apiKey: string }>({
    name: '',
    baseUrl: '',
    apiKey: '',
  });

  const { state: llmState, activeConfig, addConfig, updateConfig, deleteConfig, setActive } = useLLMContext();
  const { configs } = llmState;

  const scrollToBottom = (): void => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 外部 fillText → 填入输入框
  useEffect(() => {
    if (fillText && onFillConsumed) {
      setInput(fillText);
      onFillConsumed();
    }
  }, [fillText, onFillConsumed]);

  // ===== @工具弹出选择 =====
  const [atMenuOpen, setAtMenuOpen] = useState(false);
  const [atFilter, setAtFilter] = useState('');
  const atAnchorRef = useRef<HTMLDivElement>(null);

  const filteredTools = allTools.filter(
    (t) => t.name.includes(atFilter) || t.label.includes(atFilter)
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);

    // 检测最后一个 @ 符号
    const lastAtIndex = val.lastIndexOf('@');
    if (lastAtIndex >= 0) {
      const afterAt = val.slice(lastAtIndex + 1);
      // @ 后面有空格则关闭，否则触发菜单
      if (afterAt.includes(' ')) {
        setAtMenuOpen(false);
      } else {
        setAtFilter(afterAt);
        setAtMenuOpen(true);
      }
    } else {
      setAtMenuOpen(false);
    }
  };

  const handleAtSelect = (toolName: string) => {
    // 移除输入中的 @xxx
    const lastAtIndex = input.lastIndexOf('@');
    const newInput = lastAtIndex >= 0 ? input.slice(0, lastAtIndex).trim() : input;
    setInput(newInput);
    setAtMenuOpen(false);
    onToggleTool?.(toolName);
    // 重新聚焦输入框
    setTimeout(() => inputRef.current?.focus(), 0);
  };    

  const handleSend = (): void => {
    if (isAiResponding) return; // 响应中禁止发送
    const trimmed: string = input.trim();
    if (!trimmed) return;

    setInput('');
    onSend(trimmed);
  };

  /** 判断消息是否为正在加载中的占位消息 */
  const isPlaceholderMsg = (msg: ChatMessage): boolean => {
    return isAiResponding && msg.role === 'assistant' && (
      msg.content === '...' || msg.content === '' || msg.content === '思考中...'
    );
  };

  // ===== Model Menu Handlers =====

  const handleModelMenuOpen = (event: React.MouseEvent<HTMLElement>): void => {
    setModelMenuAnchorEl(event.currentTarget);
  };

  const handleModelMenuClose = (): void => {
    setModelMenuAnchorEl(null);
  };

  const handleSelectModel = (id: string): void => {
    setActive(id);
    handleModelMenuClose();
  };

  const handleOpenConfigDialog = (): void => {
    handleModelMenuClose();
    setDialogOpen(true);
  };

  // ===== Config Dialog Handlers =====

  const handleDialogClose = (): void => {
    setDialogOpen(false);
    setAddFormExpanded(false);
    setEditingId(null);
    setNewConfig({ name: '', baseUrl: '', apiKey: '' });
    setShowApiKey(false);
  };

  const handleSaveConfig = (): void => {
    if (!newConfig.name.trim() || !newConfig.baseUrl.trim()) return;

    if (editingId) {
      updateConfig(editingId, {
        name: newConfig.name.trim(),
        baseUrl: newConfig.baseUrl.trim(),
        apiKey: newConfig.apiKey.trim(),
      });
    } else {
      addConfig({
        name: newConfig.name.trim(),
        baseUrl: newConfig.baseUrl.trim(),
        apiKey: newConfig.apiKey.trim(),
      });
    }

    setNewConfig({ name: '', baseUrl: '', apiKey: '' });
    setEditingId(null);
    setAddFormExpanded(false);
  };

  const handleUsePreset = (preset: (typeof referencePresets)[number]): void => {
    setNewConfig({
      name: preset.name,
      baseUrl: preset.baseUrl,
      apiKey: '',
    });
    setAddFormExpanded(true);
  };

  const handleDeleteConfig = (id: string): void => {
    deleteConfig(id);
  };

  const handleEditConfig = (config: LLMConfig): void => {
    setEditingId(config.id);
    setNewConfig({
      name: config.name,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
    });
    setAddFormExpanded(true);
  };

  const handleSetActive = (id: string): void => {
    setActive(id);
  };

  return (
    <Box className="flex flex-col h-full" sx={{ bgcolor: '#0a0a0f' }}>
      {/* Messages */}
      <Box className="flex-1 overflow-y-auto px-3 py-2 light-scrollbar">
        {messages.length === 0 && showWelcome && welcomeContent ? (
          <Box className="h-full overflow-y-auto light-scrollbar">
            {welcomeContent}
          </Box>
        ) : messages.length === 0 ? (
          <Box
            className="flex items-center justify-center h-full"
            sx={{ color: '#6a6a8a' }}
          >
            <Typography sx={{ fontSize: 13, color: '#6a6a8a', fontFamily: '"SF Mono",monospace' }}>
              &gt;&gt; 输入消息开始 AI 对话...
            </Typography>
          </Box>
        ) : (
          messages.map((msg) => (
            <Box
              key={msg.id}
              sx={{
                mb: 2,
              }}
            >
              {msg.role === 'user' ? (
                /* ===== 用户消息：蓝色气泡，右对齐，无头像 ===== */
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Paper
                    elevation={0}
                    sx={{
                      maxWidth: '80%',
                      px: 1.5,
                      py: 1,
                      bgcolor: '#ff00ff',
                      color: '#fff',
                      borderRadius: '12px 12px 4px 12px',
                    }}
                  >
                    <Box sx={{ fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {msg.content}
                    </Box>
                    <Typography
                      sx={{
                        fontSize: 10,
                        color: 'rgba(255,255,255,0.7)',
                        mt: 0.5,
                        textAlign: 'right',
                      }}
                    >
                      {msg.timestamp}
                    </Typography>
                  </Paper>
                </Box>
              ) : (
                /* ===== AI 回复：全宽输出，无气泡，无背景/边框，像文档流 ===== */
                <Box sx={{ pl: 0.5, pr: 0.5 }}>
                  {/* Deep Thinking Section — collapsible */}
                  {msg.thinking && (
                    <Box sx={{ mb: 1, border: '1px solid #e8e8e8', borderRadius: 1, overflow: 'hidden' }}>
                      <Box
                        onClick={() => setThinkingExpanded(prev => ({ ...prev, [msg.id]: !prev[msg.id] }))}
                        sx={{
                          display: 'flex', alignItems: 'center', gap: 0.5,
                          px: 1, py: 0.5, cursor: 'pointer',
                          bgcolor: 'rgba(18,18,26,0.9)', fontSize: 11, color: '#6a6a8a',
                          '&:hover': { bgcolor: 'rgba(255,0,255,0.08)' },
                        }}
                      >
                        <Typography sx={{ fontSize: 11 }}>🧠 深度思考</Typography>
                        <Typography sx={{ fontSize: 10, color: '#999', ml: 'auto' }}>
                          {thinkingExpanded[msg.id] ? '点击收起' : '点击展开'}
                        </Typography>
                      </Box>
                      {thinkingExpanded[msg.id] && (
                        <Box sx={{ px: 1.5, py: 1, bgcolor: '#12121a', borderTop: '1px solid rgba(255,0,255,0.1)' }}>
                          <Typography sx={{ fontSize: 11.5, color: '#888', whiteSpace: 'pre-wrap', lineHeight: 1.5, fontFamily: 'monospace' }}>
                            {msg.thinking}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                  {/* AI 回复内容：加载占位时显示弹跳点，否则 Markdown 渲染 */}
                  {isPlaceholderMsg(msg) ? (
                    <Box className="bouncing-dots" sx={{ display: 'flex', alignItems: 'center', gap: '4px', py: 1 }}>
                      <Box className="bouncing-dot" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#888' }} />
                      <Box className="bouncing-dot" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#888' }} />
                      <Box className="bouncing-dot" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#888' }} />
                    </Box>
                  ) : (
                    <Box sx={{ fontSize: 12.5, lineHeight: 1.6 }}>
                      <MarkdownWithPreview>{msg.content}</MarkdownWithPreview>
                    </Box>
                  )}
                  <Typography
                    sx={{
                      fontSize: 10,
                      color: '#999',
                      mt: 0.5,
                    }}
                  >
                    {msg.timestamp}
                  </Typography>
                </Box>
              )}
            </Box>
          ))
        )}
        <div ref={messagesEndRef} />
      </Box>

      {/* Input Area - Redesigned */}
      <Box
        sx={{
          bgcolor: '#12121a',
          mx: 1.5,
          mb: 1.5,
          borderRadius: '12px',
          border: '1px solid rgba(255,0,255,0.15)',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {/* Large Text Input */}
        <Box sx={{ px: 1.5, pt: 1.5, pb: 1 }} ref={atAnchorRef}>
          <TextField
            fullWidth
            multiline
            maxRows={5}
            placeholder={placeholder}
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !isAiResponding) {
                e.preventDefault();
                if (atMenuOpen) { setAtMenuOpen(false); return; }
                handleSend();
              }
              if (e.key === 'Escape') setAtMenuOpen(false);
            }}
            inputRef={inputRef}
            sx={{
              '& .MuiOutlinedInput-root': {
                fontSize: 13,
                bgcolor: 'rgba(10,10,15,0.8)',
                borderRadius: '12px',
                p: 1.5,
                '& fieldset': { border: 'none' },
                '&:hover fieldset': { border: 'none' },
                '&.Mui-focused fieldset': { border: 'none' },
              },
              '& .MuiInputBase-input': {
                '&::placeholder': {
                  color: '#6a6a8a',
                  fontSize: 13,
                  opacity: 1,
                },
              },
            }}
          />

          {/* @工具弹出选择 */}
          <Popper
            open={atMenuOpen && filteredTools.length > 0}
            anchorEl={atAnchorRef.current}
            placement="top-start"
            sx={{ zIndex: 1300 }}
          >
            <Paper
              elevation={4}
              sx={{
                maxHeight: 240,
                width: 280,
                overflow: 'auto',
                borderRadius: 1.5,
                border: '1px solid rgba(255,0,255,0.2)',
              }}
            >
              {filteredTools.slice(0, 20).map((tool) => (
                <MenuItem
                  key={tool.name}
                  onClick={() => handleAtSelect(tool.name)}
                  sx={{ fontSize: 12, py: 0.8, px: 1.5 }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography sx={{ fontSize: 14, color: '#ff00ff', fontFamily: 'monospace' }}>
                      @
                    </Typography>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontWeight: 500 }}>
                        {tool.label}
                      </Typography>
                      <Typography sx={{ fontSize: 10, color: '#999', lineHeight: 1.2 }}>
                        @tool:{tool.name}
                      </Typography>
                    </Box>
                  </Box>
                </MenuItem>
              ))}
            </Paper>
          </Popper>
        </Box>

        {/* 选中的技能 Chip + 工具 Chip */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 0.5,
            px: 1.5,
            pb: 0.5,
          }}
        >
          {activeSkills.map((skill) => (
            <Chip
              key={skill.id}
              size="small"
              label={skill.name}
              onDelete={() => onRemoveSkill?.(skill.id)}
              deleteIcon={
                <Box component="span" sx={{ fontSize: 14, lineHeight: 1, color: '#666', cursor: 'pointer', mr: 0.5, '&:hover': { color: '#c62828' } }}>×</Box>
              }
              sx={{
                height: 22, fontSize: 11, bgcolor: '#e8f0fe', color: '#1a73e8', fontWeight: 500,
                '& .MuiChip-deleteIcon': { ml: 0, mr: 0, width: 16, height: 16 },
              }}
            />
          ))}
          {activeToolNames.map((toolName) => {
            const tool = allTools.find((t) => t.name === toolName);
            return (
              <Chip
                key={toolName}
                size="small"
                label={tool ? tool.label : toolName}
                onDelete={() => onRemoveTool?.(toolName)}
                deleteIcon={
                  <Box component="span" sx={{ fontSize: 14, lineHeight: 1, color: '#666', cursor: 'pointer', mr: 0.5, '&:hover': { color: '#c62828' } }}>×</Box>
                }
                sx={{
                  height: 22, fontSize: 11, bgcolor: '#e8f0fe', color: '#ff00ff', fontWeight: 500,
                  '& .MuiChip-deleteIcon': { ml: 0, mr: 0, width: 16, height: 16 },
                }}
                icon={<Typography sx={{ fontSize: 12, fontWeight: 700, mr: -0.5 }}>@</Typography>}
              />
            );
          })}
        </Box>

        {/* Divider between input and toolbar */}
        <Box sx={{ borderTop: '1px solid rgba(255,0,255,0.1)' }} />

        {/* Bottom Toolbar */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 1.5,
            py: 0.75,
          }}
        >
          {/* Left side: thinking toggle + skill + model selector */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {/* Deep Thinking Toggle */}
            <Button
              onClick={() => onThinkingModeChange?.(!isThinkingMode)}
              size="small"
              sx={{
                textTransform: 'none',
                fontSize: 11,
                fontWeight: 500,
                minWidth: 'auto',
                px: 0.75,
                py: 0.25,
                borderRadius: 1,
                color: isThinkingMode ? '#fff' : '#6a6a8a',
                bgcolor: isThinkingMode ? '#ff00ff' : 'transparent',
                border: isThinkingMode ? 'none' : '1px solid rgba(255,0,255,0.2)',
                '&:hover': {
                  bgcolor: isThinkingMode ? '#cc00cc' : 'rgba(255,0,255,0.1)',
                },
              }}
            >
              🧠 深度思考
            </Button>
            {/* Skill Selector */}
            <SkillPanel
              activeSkillIds={activeSkillIds}
              onToggleSkill={(id) => onToggleSkill?.(id)}
            />
            {/* Model Selector - Clickable Dropdown */}
            <Button
              onClick={handleModelMenuOpen}
              size="small"
              endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
              sx={{
                textTransform: 'none',
                color: '#5f6368',
                fontSize: 12,
                fontWeight: 500,
                minWidth: 'auto',
                px: 0.75,
                py: 0.25,
                '&:hover': {
                  color: '#ff00ff',
                  bgcolor: 'transparent',
                },
              }}
            >
              {_selectedModel?.name || '模型'}
            </Button>

            {/* Model Selection Menu */}
            <Menu
              anchorEl={modelMenuAnchorEl}
              open={modelMenuOpen}
              onClose={handleModelMenuClose}
              anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
              transformOrigin={{ horizontal: 'left', vertical: 'top' }}
              PaperProps={{
                sx: { minWidth: 200, mt: 0.5 },
              }}
            >
              {configs.map((config) => {
                const isActive: boolean = config.id === llmState.activeId;
                return (
                  <MenuItem
                    key={config.id}
                    onClick={() => handleSelectModel(config.id)}
                    sx={{ fontSize: 13, py: 1 }}
                  >
                    <Box
                      className="flex items-center justify-between w-full"
                      sx={{ gap: 1 }}
                    >
                      <Box className="flex items-center gap-1.5">
                        {isActive ? (
                          <CheckIcon sx={{ fontSize: 16, color: '#ff00ff' }} />
                        ) : (
                          <Box sx={{ width: 16 }} />
                        )}
                        <Typography sx={{ fontSize: 13 }}>
                          {config.name}
                        </Typography>
                      </Box>
                      {isActive && (
                        <Typography sx={{ fontSize: 11, color: '#ff00ff' }}>
                          使用中
                        </Typography>
                      )}
                    </Box>
                  </MenuItem>
                );
              })}

              {configs.length > 0 && <Divider />}

              {/* "配置大模型" Menu Item */}
              <MenuItem
                onClick={handleOpenConfigDialog}
                sx={{ fontSize: 13, py: 1 }}
              >
                <SettingsIcon sx={{ fontSize: 16, mr: 1, color: '#666' }} />
                配置大模型
              </MenuItem>
            </Menu>
          </Box>

          {/* Right side: action buttons */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
            <IconButton
              size="small"
              sx={{
                color: '#5f6368',
                width: 30,
                height: 30,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' },
              }}
            >
              <AttachFileIcon sx={{ fontSize: 18 }} />
            </IconButton>
            <IconButton
              size="small"
              sx={{
                color: '#5f6368',
                width: 30,
                height: 30,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' },
              }}
            >
              <MicIcon sx={{ fontSize: 18 }} />
            </IconButton>
            {isAiResponding ? (
              <IconButton
                size="small"
                onClick={onStop}
                title="结束对话"
                sx={{
                  bgcolor: '#e53935',
                  color: '#fff',
                  '&:hover': { bgcolor: '#c62828' },
                  width: 30,
                  height: 30,
                  ml: 0.5,
                  animation: 'pulse-red 1.5s ease-in-out infinite',
                }}
              >
                <StopIcon sx={{ fontSize: 16 }} />
              </IconButton>
            ) : (
              <IconButton
                size="small"
                onClick={handleSend}
                disabled={!input.trim()}
                sx={{
                  bgcolor: input.trim() ? '#ff00ff' : '#3a3a5a',
                  color: '#fff',
                  '&:hover': { bgcolor: '#cc00cc', boxShadow: '0 0 15px #ff00ff' },
                  width: 30,
                  height: 30,
                  ml: 0.5,
                  '&.Mui-disabled': {
                    bgcolor: '#3a3a5a',
                    color: '#6a6a8a',
                  },
                }}
              >
                <SendIcon sx={{ fontSize: 16 }} />
              </IconButton>
            )}
          </Box>
        </Box>
      </Box>

      {/* ===== 配置大模型 Dialog ===== */}
      <Dialog
        open={dialogOpen}
        onClose={handleDialogClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>
          {editingId ? '编辑模型配置' : '配置大模型'}
        </DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          {/* Saved Configs List */}
          {configs.length === 0 ? (
            <Box className="text-center py-4">
              <Typography variant="body2" color="text.secondary">
                暂无已保存的模型配置
              </Typography>
            </Box>
          ) : (
            <List dense disablePadding sx={{ mb: 2 }}>
              {configs.map((config) => {
                const isRowActive: boolean = config.id === llmState.activeId;
                return (
                  <ListItem
                    key={config.id}
                    sx={{
                      px: 1.5,
                      py: 0.75,
                      borderRadius: 1,
                      mb: 0.5,
                      bgcolor: isRowActive ? '#f0f7ff' : 'transparent',
                      border: '1px solid',
                      borderColor: isRowActive ? '#0078d4' : '#e8e8e8',
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box className="flex items-center gap-1">
                          <Typography sx={{ fontSize: 13, fontWeight: 500 }}>
                            {config.name}
                          </Typography>
                          {isRowActive && (
                            <Chip
                              label="使用中"
                              size="small"
                              color="primary"
                              sx={{ height: 18, fontSize: 10 }}
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Typography
                          sx={{
                            fontSize: 11,
                            fontFamily: 'monospace',
                            color: '#999',
                            mt: 0.25,
                            wordBreak: 'break-all',
                          }}
                        >
                          {config.baseUrl}
                        </Typography>
                      }
                    />
                    <Box className="flex items-center gap-0.5" sx={{ flexShrink: 0 }}>
                      <Button
                        size="small"
                        variant="text"
                        sx={{ fontSize: 11, minWidth: 'auto', px: 0.75, color: '#555' }}
                        onClick={() => handleEditConfig(config)}
                      >
                        编辑
                      </Button>
                      {!isRowActive && (
                        <Button
                          size="small"
                          variant="text"
                          sx={{ fontSize: 11, minWidth: 'auto', px: 0.75 }}
                          onClick={() => handleSetActive(config.id)}
                        >
                          激活
                        </Button>
                      )}
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteConfig(config.id)}
                        sx={{
                          color: '#e53935',
                          width: 28,
                          height: 28,
                        }}
                      >
                        <DeleteIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                  </ListItem>
                );
              })}
            </List>
          )}

          {/* Add Config Toggle Button */}
          {!addFormExpanded && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => {
                setNewConfig({ name: '', baseUrl: '', apiKey: '' });
                setAddFormExpanded(true);
              }}
              sx={{ fontSize: 12, mb: 2 }}
            >
              添加配置
            </Button>
          )}

          {/* Add Config Form */}
          {addFormExpanded && (
            <Box
              sx={{
                p: 2,
                border: '1px solid rgba(255,0,255,0.2)',
                borderRadius: 2,
                bgcolor: '#fafafa',
                mb: 2,
              }}
            >
              <Typography
                sx={{ fontSize: 13, fontWeight: 600, mb: 1.5 }}
              >
                {editingId ? '编辑模型配置' : '新建模型配置'}
              </Typography>

              {/* Presets */}
              <Box className="flex flex-wrap gap-1 mb-2">
                {referencePresets.map((preset) => (
                  <Chip
                    key={preset.name}
                    label={`${preset.name} (${preset.provider})`}
                    size="small"
                    variant="outlined"
                    onClick={() => handleUsePreset(preset)}
                    sx={{
                      height: 22,
                      fontSize: 10,
                      borderColor: '#d0d0d0',
                      '&:hover': {
                        borderColor: '#0078d4',
                        bgcolor: '#f0f7ff',
                      },
                    }}
                  />
                ))}
              </Box>

              <TextField
                fullWidth
                label="模型名称"
                size="small"
                value={newConfig.name}
                onChange={(e) =>
                  setNewConfig({ ...newConfig, name: e.target.value })
                }
                placeholder="例如：GPT-4o"
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                label="Base URL"
                size="small"
                value={newConfig.baseUrl}
                onChange={(e) =>
                  setNewConfig({ ...newConfig, baseUrl: e.target.value })
                }
                placeholder="https://api.openai.com/v1"
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                label="API Key"
                size="small"
                type={showApiKey ? 'text' : 'password'}
                value={newConfig.apiKey}
                onChange={(e) =>
                  setNewConfig({ ...newConfig, apiKey: e.target.value })
                }
                placeholder="sk-..."
                sx={{ mb: 1.5 }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowApiKey(!showApiKey)}
                        edge="end"
                      >
                        {showApiKey ? (
                          <VisibilityOff fontSize="small" />
                        ) : (
                          <Visibility fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Box className="flex items-center gap-1.5">
                <Button
                  variant="contained"
                  size="small"
                  onClick={handleSaveConfig}
                  disabled={!newConfig.name.trim() || !newConfig.baseUrl.trim()}
                  sx={{ fontSize: 12 }}
                >
                  {editingId ? '更新' : '保存'}
                </Button>
                <Button
                  variant="text"
                  size="small"
                  onClick={() => {
                    setAddFormExpanded(false);
                    setEditingId(null);
                    setNewConfig({ name: '', baseUrl: '', apiKey: '' });
                  }}
                  sx={{ fontSize: 12, color: '#666' }}
                >
                  取消
                </Button>
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleDialogClose} color="inherit">
            关闭
          </Button>
        </DialogActions>
      </Dialog>
      {/* 全局动画 */}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-8px); }
        }
        @keyframes pulse-red {
          0%, 100% { box-shadow: 0 0 0 0 rgba(229,57,53,0.4); }
          50% { box-shadow: 0 0 0 6px rgba(229,57,53,0); }
        }
        .bouncing-dot:nth-child(1) { animation: bounce 1.2s ease-in-out infinite; animation-delay: 0s; }
        .bouncing-dot:nth-child(2) { animation: bounce 1.2s ease-in-out infinite; animation-delay: 0.15s; }
        .bouncing-dot:nth-child(3) { animation: bounce 1.2s ease-in-out infinite; animation-delay: 0.3s; }
      `}</style>
    </Box>
  );
};

export default AIChat;
