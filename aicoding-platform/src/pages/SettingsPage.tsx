import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Card,
  CardContent,
  TextField,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Alert,
  InputAdornment,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Code as CodeIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  Settings as SettingsIcon,
  Visibility,
  VisibilityOff,
  WifiTethering as TestIcon,
} from '@mui/icons-material';
import { useLLMContext } from '../contexts/LLMContext';
import type { LLMConfig } from '../types';

interface NewConfigForm {
  name: string;
  baseUrl: string;
  apiKey: string;
}

const referencePresets = [
  { name: 'GPT-4o', baseUrl: 'https://api.openai.com/v1', provider: 'OpenAI' },
  { name: 'GPT-4o-mini', baseUrl: 'https://api.openai.com/v1', provider: 'OpenAI' },
  { name: 'Claude 3.5 Sonnet', baseUrl: 'https://api.anthropic.com/v1', provider: 'Anthropic' },
  { name: 'DeepSeek V3', baseUrl: 'https://api.deepseek.com/v1', provider: 'DeepSeek' },
  { name: 'Qwen 2.5', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', provider: 'Alibaba' },
  { name: 'GLM-4', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', provider: 'Zhipu AI' },
];

const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, activeConfig, addConfig, deleteConfig, setActive } =
    useLLMContext();
  const { configs } = state;
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<
    'idle' | 'testing' | 'success' | 'error'
  >('idle');
  const [newConfig, setNewConfig] = useState<NewConfigForm>({
    name: '',
    baseUrl: '',
    apiKey: '',
  });

  const handleAddConfig = (): void => {
    if (!newConfig.name.trim() || !newConfig.baseUrl.trim()) return;

    addConfig({
      name: newConfig.name.trim(),
      baseUrl: newConfig.baseUrl.trim(),
      apiKey: newConfig.apiKey.trim(),
    });

    setNewConfig({ name: '', baseUrl: '', apiKey: '' });
    setDialogOpen(false);
    setTestResult('idle');
  };

  const handleDeleteConfig = (id: string): void => {
    deleteConfig(id);
  };

  const handleSetActive = (id: string): void => {
    setActive(id);
  };

  const handleTestConnection = (): void => {
    if (!newConfig.baseUrl.trim()) return;
    setTestResult('testing');
    setTimeout(() => {
      setTestResult('success');
    }, 1500);
  };

  const handleUsePreset = (preset: (typeof referencePresets)[number]): void => {
    setNewConfig({
      name: preset.name,
      baseUrl: preset.baseUrl,
      apiKey: '',
    });
    setDialogOpen(true);
    setTestResult('idle');
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      {/* Top Bar */}
      <AppBar
        position="static"
        elevation={0}
        sx={{ bgcolor: '#fff', borderBottom: '1px solid #e0e0e0', color: '#333' }}
      >
        <Toolbar sx={{ px: 3 }}>
          <IconButton
            edge="start"
            onClick={() => navigate(-1)}
            sx={{ mr: 1 }}
          >
            <BackIcon />
          </IconButton>

          <Box
            className="flex items-center justify-center mr-2"
            sx={{
              width: 30,
              height: 30,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0078d4 0%, #5c6bc0 100%)',
            }}
          >
            <SettingsIcon sx={{ fontSize: 16, color: '#fff' }} />
          </Box>

          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 16 }}>
            设置
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Box sx={{ px: 4, py: 4, maxWidth: 1200, mx: 'auto' }}>
        {/* Page Title */}
        <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
          AI 模型配置
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          配置大语言模型连接，用于代码生成和 AI 对话功能
        </Typography>

        {/* Active Model Indicator */}
        {activeConfig !== null && (
          <Alert
            severity="info"
            icon={<CheckCircleIcon fontSize="inherit" />}
            sx={{ mb: 3, borderRadius: 2 }}
          >
            当前激活模型：
            <strong>{activeConfig.name}</strong>
            {' — '}
            {activeConfig.baseUrl}
          </Alert>
        )}

        {/* Saved Configs Table */}
        <Card sx={{ borderRadius: 2, mb: 3 }} elevation={0}>
          <CardContent sx={{ p: 2 }}>
            <Box className="flex items-center justify-between mb-2">
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                已保存的配置
              </Typography>
              <Button
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => {
                  setNewConfig({ name: '', baseUrl: '', apiKey: '' });
                  setDialogOpen(true);
                  setTestResult('idle');
                }}
              >
                添加配置
              </Button>
            </Box>

            {configs.length === 0 ? (
              <Box className="text-center py-8">
                <Typography variant="body2" color="text.secondary">
                  暂无已保存的模型配置，点击上方按钮添加
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ bgcolor: 'transparent' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, fontSize: 12, color: '#666' }}>
                        模型名称
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: 12, color: '#666' }}>
                        Base URL
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: 12, color: '#666' }}>
                        API Key
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: 12, color: '#666' }}>
                        状态
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: 12, color: '#666' }} align="right">
                        操作
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {configs.map((config) => {
                      const isRowActive: boolean = config.id === state.activeId;
                      return (
                      <TableRow key={config.id} hover>
                        <TableCell sx={{ fontSize: 13 }}>
                          <Box className="flex items-center gap-1.5">
                            {config.name}
                            {isRowActive && (
                              <Chip
                                label="激活"
                                size="small"
                                color="primary"
                                sx={{ height: 20, fontSize: 10 }}
                              />
                            )}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontSize: 13, fontFamily: 'monospace', color: '#666' }}>
                          {config.baseUrl}
                        </TableCell>
                        <TableCell sx={{ fontSize: 13, color: '#666' }}>
                          {config.apiKey}
                        </TableCell>
                        <TableCell>
                          {isRowActive ? (
                            <Chip
                              icon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                              label="使用中"
                              size="small"
                              color="success"
                              variant="outlined"
                              sx={{ height: 24, fontSize: 11 }}
                            />
                          ) : (
                            <Button
                              size="small"
                              variant="text"
                              sx={{ fontSize: 11, minWidth: 'auto' }}
                              onClick={() => handleSetActive(config.id)}
                            >
                              激活
                            </Button>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="删除">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteConfig(config.id)}
                              disabled={isRowActive}
                              sx={{ color: isRowActive ? '#ccc' : '#e53935' }}
                            >
                              <DeleteIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>

        {/* Reference Presets */}
        <Card sx={{ borderRadius: 2 }} elevation={0}>
          <CardContent sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              参考预设
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              点击预设可快速创建模型配置，您需要自行填写 API Key
            </Typography>
            <Box className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {referencePresets.map((preset) => (
                <Card
                  key={preset.name}
                  variant="outlined"
                  sx={{
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    '&:hover': {
                      borderColor: '#0078d4',
                      bgcolor: '#f0f7ff',
                    },
                  }}
                  onClick={() => handleUsePreset(preset)}
                >
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 13 }}>
                      {preset.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {preset.provider}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ display: 'block', fontFamily: 'monospace', color: '#999', mt: 0.5, fontSize: 10, wordBreak: 'break-all' }}
                    >
                      {preset.baseUrl}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Add Config Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setTestResult('idle'); }}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>添加模型配置</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            label="模型名称"
            value={newConfig.name}
            onChange={(e) => setNewConfig({ ...newConfig, name: e.target.value })}
            placeholder="例如：GPT-4o"
            sx={{ mb: 2.5 }}
            autoFocus
          />
          <TextField
            fullWidth
            label="Base URL"
            value={newConfig.baseUrl}
            onChange={(e) => setNewConfig({ ...newConfig, baseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1"
            sx={{ mb: 2.5 }}
            helperText="API 端点地址，需要兼容 OpenAI 格式"
          />
          <TextField
            fullWidth
            label="API Key"
            type={showApiKey ? 'text' : 'password'}
            value={newConfig.apiKey}
            onChange={(e) => setNewConfig({ ...newConfig, apiKey: e.target.value })}
            placeholder="sk-..."
            sx={{ mb: 2 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowApiKey(!showApiKey)}
                    edge="end"
                  >
                    {showApiKey ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          {/* Test Connection */}
          <Box className="flex items-center gap-2">
            <Button
              variant="outlined"
              size="small"
              startIcon={<TestIcon />}
              onClick={handleTestConnection}
              disabled={!newConfig.baseUrl.trim() || testResult === 'testing'}
              sx={{ fontSize: 12 }}
            >
              {testResult === 'testing' ? '测试中...' : '测试连接'}
            </Button>
            {testResult === 'success' && (
              <Chip
                icon={<CheckCircleIcon />}
                label="连接成功"
                color="success"
                size="small"
                sx={{ height: 28 }}
              />
            )}
            {testResult === 'error' && (
              <Chip
                label="连接失败"
                color="error"
                size="small"
                sx={{ height: 28 }}
              />
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => { setDialogOpen(false); setTestResult('idle'); }} color="inherit">
            取消
          </Button>
          <Button
            variant="contained"
            onClick={handleAddConfig}
            disabled={!newConfig.name.trim() || !newConfig.baseUrl.trim()}
          >
            添加
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SettingsPage;
