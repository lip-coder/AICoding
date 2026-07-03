import React from 'react';
import { Box, Typography, Chip, Button } from '@mui/material';
import {
  Code as CodeIcon,
  AutoAwesome as AiIcon,
  Preview as PreviewIcon,
  Style as DesignIcon,
} from '@mui/icons-material';

const features = [
  {
    icon: <AiIcon sx={{ fontSize: 22, color: '#0078d4' }} />,
    title: 'AI 对话编程',
    desc: '集成多种大模型，支持深度思考模式，边聊边写代码',
  },
  {
    icon: <CodeIcon sx={{ fontSize: 22, color: '#5c6bc0' }} />,
    title: '在线 IDE',
    desc: '内置代码编辑器，支持语法高亮、文件树、实时保存',
  },
  {
    icon: <PreviewIcon sx={{ fontSize: 22, color: '#00897b' }} />,
    title: '实时预览',
    desc: 'AI 生成的 HTML/Vue 代码可直接在对话中预览效果',
  },
  {
    icon: <DesignIcon sx={{ fontSize: 22, color: '#f57c00' }} />,
    title: '设计绘图',
    desc: '支持 UI 设计稿生成、组件库导入、界面编辑',
  },
];

const examples = [
  '用 HTML 和 CSS 做一个带3D效果的卡片组件',
  '使用 Vue 3 写一个待办事项列表，支持添加和删除',
  '帮我分析这段代码的性能瓶颈并给出优化建议',
  '用 Tailwind CSS 设计一个现代化的登录页面',
];

export interface WelcomePageProps {
  onExampleClick: (text: string) => void;
}

const WelcomePage: React.FC<WelcomePageProps> = ({ onExampleClick }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        px: 3,
        py: 4,
        minHeight: '100%',
      }}
    >
      {/* Logo + 标题 */}
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 48,
            height: 48,
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #0078d4 0%, #5c6bc0 100%)',
            mb: 1.5,
          }}
        >
          <CodeIcon sx={{ fontSize: 26, color: '#fff' }} />
        </Box>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, fontSize: 20, mb: 0.5 }}
        >
          AI<span style={{ color: '#0078d4' }}>coding</span>
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: '#888', maxWidth: 360 }}>
          智能代码助手 · 在对话中生成、预览、迭代你的代码项目
        </Typography>
      </Box>

      {/* 功能卡片 */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1.5,
          mb: 3,
          maxWidth: 480,
          width: '100%',
        }}
      >
        {features.map((f) => (
          <Box
            key={f.title}
            sx={{
              p: 1.5,
              borderRadius: 2,
              border: '1px solid #e8e8e8',
              bgcolor: '#fff',
              '&:hover': { borderColor: '#0078d4', boxShadow: '0 1px 4px rgba(0,120,212,0.1)' },
              transition: 'all 0.2s',
            }}
          >
            <Box sx={{ mb: 0.5 }}>{f.icon}</Box>
            <Typography sx={{ fontSize: 12, fontWeight: 600, mb: 0.25 }}>
              {f.title}
            </Typography>
            <Typography sx={{ fontSize: 10.5, color: '#888', lineHeight: 1.4 }}>
              {f.desc}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* 示例提示 */}
      <Box sx={{ maxWidth: 480, width: '100%' }}>
        <Typography
          sx={{ fontSize: 11, color: '#999', mb: 1, textAlign: 'center' }}
        >
          试试这些示例提示
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, justifyContent: 'center' }}>
          {examples.map((ex) => (
            <Chip
              key={ex}
              label={ex}
              size="small"
              onClick={() => onExampleClick(ex)}
              sx={{
                fontSize: 11,
                bgcolor: '#f0f4ff',
                color: '#1a73e8',
                border: '1px solid #d0ddf5',
                height: 28,
                maxWidth: '100%',
                '&:hover': { bgcolor: '#e3edff' },
                '& .MuiChip-label': {
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                },
              }}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default WelcomePage;
