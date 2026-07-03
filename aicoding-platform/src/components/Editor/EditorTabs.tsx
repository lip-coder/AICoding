import React from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import {
  Close as CloseIcon,
  Circle as DotIcon,
} from '@mui/icons-material';

interface EditorFile {
  id: string;
  fileName: string;
  language: string;
  isDirty: boolean;
}

interface EditorTabsProps {
  tabs: EditorFile[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string, e: React.MouseEvent) => void;
}

const getFileIcon = (fileName: string): { color: string; label: string } => {
  const ext = fileName.split('.').pop() || '';
  const map: Record<string, { color: string; label: string }> = {
    tsx: { color: '#61DAFB', label: 'TSX' },
    ts: { color: '#3178C6', label: 'TS' },
    jsx: { color: '#61DAFB', label: 'JSX' },
    js: { color: '#F7DF1E', label: 'JS' },
    css: { color: '#42A5F5', label: 'CSS' },
    json: { color: '#FBC02D', label: 'JSON' },
    md: { color: '#81C784', label: 'MD' },
    html: { color: '#E44D26', label: 'HTML' },
  };
  return map[ext] || { color: '#999', label: ext.toUpperCase() };
};

const EditorTabs: React.FC<EditorTabsProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
}) => {
  return (
    <Box
      className="flex items-center overflow-x-auto flex-shrink-0"
      sx={{
        height: 36,
        bgcolor: '#2d2d2d',
        borderBottom: '1px solid #252526',
        '&::-webkit-scrollbar': { height: 0 },
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        const fileIcon = getFileIcon(tab.fileName);
        const displayName = tab.fileName.split('/').pop() || tab.fileName;

        return (
          <Box
            key={tab.id}
            className="flex items-center gap-1.5 cursor-pointer flex-shrink-0 h-full px-3"
            sx={{
              bgcolor: isActive ? '#1e1e1e' : 'transparent',
              borderRight: '1px solid #252526',
              borderTop: isActive ? '2px solid #0078d4' : '2px solid transparent',
              '&:hover': {
                bgcolor: isActive ? '#1e1e1e' : '#2a2a2a',
              },
            }}
            onClick={() => onSelectTab(tab.id)}
          >
            {/* File type indicator dot */}
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: fileIcon.color,
                flexShrink: 0,
              }}
            />

            {/* File name */}
            <Typography
              sx={{
                fontSize: 12.5,
                color: isActive ? '#fff' : '#999',
                whiteSpace: 'nowrap',
                maxWidth: 140,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {displayName}
            </Typography>

            {/* Dirty indicator */}
            {tab.isDirty && (
              <DotIcon sx={{ fontSize: 10, color: '#fff', opacity: 0.7 }} />
            )}

            {/* Close button */}
            <Tooltip title="关闭">
              <IconButton
                size="small"
                onClick={(e) => onCloseTab(tab.id, e)}
                sx={{
                  p: 0,
                  ml: 0.5,
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.1)',
                  },
                }}
              >
                <CloseIcon sx={{ fontSize: 14, color: '#999' }} />
              </IconButton>
            </Tooltip>
          </Box>
        );
      })}
    </Box>
  );
};

export default EditorTabs;
