import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import {
  OpenInBrowser as BrowserIcon,
  Refresh as RefreshIcon,
  Smartphone as MobileIcon,
  Tablet as TabletIcon,
  DesktopWindows as DesktopIcon,
} from '@mui/icons-material';

const PreviewPanel: React.FC = () => {
  return (
    <Box className="flex flex-col h-full" sx={{ bgcolor: '#fff' }}>
      {/* Preview Toolbar */}
      <Box
        className="flex items-center justify-between px-3 h-9 flex-shrink-0"
        sx={{
          bgcolor: '#f0f0f0',
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        <Typography sx={{ fontSize: 12, fontWeight: 500, color: '#666' }}>
          预览
        </Typography>
        <Box className="flex items-center gap-0.5">
          <IconButton size="small" sx={{ p: 0.5 }}>
            <MobileIcon sx={{ fontSize: 16, color: '#999' }} />
          </IconButton>
          <IconButton size="small" sx={{ p: 0.5 }}>
            <TabletIcon sx={{ fontSize: 16, color: '#999' }} />
          </IconButton>
          <IconButton size="small" sx={{ p: 0.5 }}>
            <DesktopIcon sx={{ fontSize: 16, color: '#0078d4' }} />
          </IconButton>
          <Box sx={{ width: 1, height: 16, bgcolor: '#d0d0d0', mx: 0.5 }} />
          <IconButton size="small" sx={{ p: 0.5 }}>
            <RefreshIcon sx={{ fontSize: 16, color: '#666' }} />
          </IconButton>
          <IconButton size="small" sx={{ p: 0.5 }}>
            <BrowserIcon sx={{ fontSize: 16, color: '#666' }} />
          </IconButton>
        </Box>
      </Box>

      {/* Preview Content */}
      <Box className="flex-1 flex items-center justify-center" sx={{ bgcolor: '#fafafa' }}>
        {/* Mock preview: show a simple rendered page */}
        <Box
          className="overflow-auto"
          sx={{
            width: '95%',
            height: '90%',
            bgcolor: '#fff',
            border: '1px solid #e0e0e0',
            borderRadius: 1,
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}
        >
          {/* Mock Header */}
          <Box
            sx={{
              height: 48,
              bgcolor: '#1976d2',
              display: 'flex',
              alignItems: 'center',
              px: 3,
            }}
          >
            <Typography sx={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>
              首页
            </Typography>
          </Box>

          {/* Mock Content */}
          <Box sx={{ p: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 1, fontSize: 18 }}>
              欢迎使用 AIcoding
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3, fontSize: 13 }}>
              这是一个 AI 驱动的全栈开发平台。在左侧编辑器中修改代码，预览将实时更新。
            </Typography>

            {/* Mock Cards */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {[
                { title: '代码生成', desc: 'AI 智能生成高质量代码' },
                { title: '架构设计', desc: '可视化设计系统架构' },
                { title: '一键部署', desc: '快速部署到云端环境' },
              ].map((card) => (
                <Box
                  key={card.title}
                  sx={{
                    width: 160,
                    p: 2,
                    borderRadius: 2,
                    border: '1px solid #e0e0e0',
                  }}
                >
                  <Typography sx={{ fontWeight: 600, fontSize: 13, mb: 0.5 }}>
                    {card.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {card.desc}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default PreviewPanel;
