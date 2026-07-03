import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  IconButton,
  Button,
  Typography,
  Tooltip,
  ToggleButtonGroup,
  ToggleButton,
  TextField,
} from '@mui/material';
import {
  Code as CodeIcon,
  Settings as SettingsIcon,
  AccountTree as DesignIcon,
  ArrowBack as BackIcon,
  Send as SendIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
} from '@mui/icons-material';
import ComponentPalette from '../components/ComponentPalette/ComponentPalette';
import DesignCanvas from '../components/DesignCanvas/DesignCanvas';
import PropertyPanel from '../components/PropertyPanel/PropertyPanel';

export interface DesignNode {
  id: string;
  type: 'entity' | 'class' | 'interface' | 'lifeline' | 'swimlane';
  name: string;
  x: number;
  y: number;
  attributes: DesignAttribute[];
  methods?: DesignMethod[];
}

export interface DesignAttribute {
  name: string;
  type: string;
  isPrimary?: boolean;
}

export interface DesignMethod {
  name: string;
  returnType: string;
  params: DesignAttribute[];
}

export interface DesignEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'association' | 'inheritance' | 'implementation' | 'message';
  label?: string;
}

const mockNodes: DesignNode[] = [
  {
    id: 'node-1',
    type: 'entity',
    name: '用户',
    x: 180,
    y: 100,
    attributes: [
      { name: 'id', type: 'bigint', isPrimary: true },
      { name: 'username', type: 'varchar(50)' },
      { name: 'email', type: 'varchar(100)' },
      { name: 'password_hash', type: 'varchar(255)' },
      { name: 'created_at', type: 'timestamp' },
    ],
  },
  {
    id: 'node-2',
    type: 'entity',
    name: '订单',
    x: 520,
    y: 100,
    attributes: [
      { name: 'id', type: 'bigint', isPrimary: true },
      { name: 'user_id', type: 'bigint' },
      { name: 'total_amount', type: 'decimal(10,2)' },
      { name: 'status', type: 'varchar(20)' },
      { name: 'created_at', type: 'timestamp' },
    ],
  },
  {
    id: 'node-3',
    type: 'entity',
    name: '商品',
    x: 350,
    y: 350,
    attributes: [
      { name: 'id', type: 'bigint', isPrimary: true },
      { name: 'name', type: 'varchar(100)' },
      { name: 'price', type: 'decimal(10,2)' },
      { name: 'stock', type: 'int' },
    ],
  },
];

const mockEdges: DesignEdge[] = [
  {
    id: 'edge-1',
    sourceId: 'node-1',
    targetId: 'node-2',
    type: 'association',
    label: '1:N 下单',
  },
  {
    id: 'edge-2',
    sourceId: 'node-2',
    targetId: 'node-3',
    type: 'association',
    label: 'N:M 包含',
  },
];

const DesignEditor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodes] = useState<DesignNode[]>(mockNodes);
  const [edges] = useState<DesignEdge[]>(mockEdges);
  const [aiPrompt, setAiPrompt] = useState<string>('');

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const handleNodeSelect = (nodeId: string | null): void => {
    setSelectedNodeId(nodeId);
  };

  const handleSendPrompt = (): void => {
    if (!aiPrompt.trim()) return;
    // In a real app, this would send the prompt to the AI model
    setAiPrompt('');
  };

  return (
    <Box className="flex flex-col h-screen overflow-hidden">
      {/* ===== Top Navigation Bar ===== */}
      <Box
        className="flex items-center h-12 px-3 flex-shrink-0"
        sx={{
          bgcolor: '#252526',
          borderBottom: '1px solid #3c3c3c',
          color: '#cccccc',
        }}
      >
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

        <Typography sx={{ fontSize: 13, color: '#ccc', mr: 3 }}>
          电商平台后端
        </Typography>

        {/* Mode Switch */}
        <ToggleButtonGroup
          size="small"
          value="design"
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
            onClick={() => navigate(`/project/${id}/code`)}
          >
            <CodeIcon sx={{ fontSize: 14, mr: 0.5 }} />
            代码
          </ToggleButton>
          <ToggleButton value="design" onClick={() => {}}>
            <DesignIcon sx={{ fontSize: 14, mr: 0.5 }} />
            设计
          </ToggleButton>
        </ToggleButtonGroup>

        <Box className="flex-1" />

        {/* Canvas Controls */}
        <Tooltip title="撤销">
          <IconButton size="small" sx={{ color: '#ccc', mr: 0.5 }}>
            <UndoIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="重做">
          <IconButton size="small" sx={{ color: '#ccc', mr: 0.5 }}>
            <RedoIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="缩小">
          <IconButton size="small" sx={{ color: '#ccc', mr: 0.5 }}>
            <ZoomOutIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="放大">
          <IconButton size="small" sx={{ color: '#ccc', mr: 1 }}>
            <ZoomInIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>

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
        {/* Left: Component Palette (220px) */}
        <Box
          className="flex-shrink-0 overflow-y-auto"
          sx={{
            width: 220,
            bgcolor: '#252526',
            borderRight: '1px solid #3c3c3c',
          }}
        >
          <ComponentPalette />
        </Box>

        {/* Center: Design Canvas */}
        <Box className="flex-1 overflow-hidden" sx={{ bgcolor: '#f8f9fa' }}>
          <DesignCanvas
            nodes={nodes}
            edges={edges}
            selectedNodeId={selectedNodeId}
            onNodeSelect={handleNodeSelect}
          />
        </Box>

        {/* Right: Property Panel (280px) */}
        <Box
          className="flex-shrink-0 overflow-y-auto"
          sx={{
            width: 280,
            bgcolor: '#fff',
            borderLeft: '1px solid #e0e0e0',
          }}
        >
          <PropertyPanel selectedNode={selectedNode} />
        </Box>
      </Box>

      {/* ===== Bottom AI Input Bar ===== */}
      <Box
        className="flex items-center gap-2 px-4 py-2 flex-shrink-0"
        sx={{
          bgcolor: '#fff',
          borderTop: '1px solid #e0e0e0',
        }}
      >
        <DesignIcon sx={{ fontSize: 18, color: '#0078d4' }} />
        <Typography
          variant="caption"
          sx={{ color: '#999', whiteSpace: 'nowrap', mr: 1 }}
        >
          AI 设计助手
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="描述你想要的架构设计，AI 将自动生成（例如：创建一个用户-订单-商品的 ER 图）"
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendPrompt();
            }
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              fontSize: 13,
              bgcolor: '#f5f5f5',
              '& fieldset': { borderColor: '#e0e0e0' },
            },
          }}
        />
        <Button
          variant="contained"
          size="small"
          endIcon={<SendIcon sx={{ fontSize: 16 }} />}
          onClick={handleSendPrompt}
          disabled={!aiPrompt.trim()}
          sx={{ fontSize: 12, py: 0.8, px: 2, minWidth: 'auto' }}
        >
          生成
        </Button>
      </Box>
    </Box>
  );
};

export default DesignEditor;
