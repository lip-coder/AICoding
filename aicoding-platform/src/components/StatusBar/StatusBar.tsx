import React from 'react';
import { Box, Typography } from '@mui/material';
import {
  AccountTree as GitIcon,
  Check as CheckIcon,
  ErrorOutline as ErrorIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';

interface StatusBarProps {
  branch: string;
  saveStatus: '已保存' | '未保存' | '保存中' | '错误';
  cursorLine: number;
  cursorColumn: number;
  encoding: string;
  language: string;
}

const StatusBar: React.FC<StatusBarProps> = ({
  branch,
  saveStatus,
  cursorLine,
  cursorColumn,
  encoding,
  language,
}) => {
  const getSaveIcon = (): React.ReactNode => {
    switch (saveStatus) {
      case '已保存':
        return <CheckIcon sx={{ fontSize: 13, color: '#6a9955' }} />;
      case '未保存':
        return <ErrorIcon sx={{ fontSize: 13, color: '#e5c07b' }} />;
      case '保存中':
        return <SyncIcon sx={{ fontSize: 13, color: '#61afef' }} />;
      case '错误':
        return <ErrorIcon sx={{ fontSize: 13, color: '#e06c75' }} />;
      default:
        return null;
    }
  };

  return (
    <Box
      className="flex items-center justify-between h-6 px-3 flex-shrink-0 select-none"
      sx={{
        bgcolor: '#007acc',
        color: '#fff',
      }}
    >
      {/* Left Section */}
      <Box className="flex items-center gap-3">
        {/* Git Branch */}
        <Box className="flex items-center gap-1 cursor-pointer hover:bg-white/10 px-1 rounded">
          <GitIcon sx={{ fontSize: 13 }} />
          <Typography sx={{ fontSize: 12, fontWeight: 400 }}>
            {branch}
          </Typography>
        </Box>

        {/* Save Status */}
        <Box className="flex items-center gap-1">
          {getSaveIcon()}
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.85)' }}>
            {saveStatus}
          </Typography>
        </Box>
      </Box>

      {/* Right Section */}
      <Box className="flex items-center gap-3">
        {/* Cursor Position */}
        <Box className="cursor-pointer hover:bg-white/10 px-1 rounded">
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.85)' }}>
            行 {cursorLine}, 列 {cursorColumn}
          </Typography>
        </Box>

        {/* Indentation */}
        <Box className="cursor-pointer hover:bg-white/10 px-1 rounded">
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.85)' }}>
            空格: 2
          </Typography>
        </Box>

        {/* Encoding */}
        <Box className="cursor-pointer hover:bg-white/10 px-1 rounded">
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.85)' }}>
            {encoding}
          </Typography>
        </Box>

        {/* Language */}
        <Box className="cursor-pointer hover:bg-white/10 px-1 rounded">
          <Typography sx={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.85)' }}>
            {language.toUpperCase()}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default StatusBar;
