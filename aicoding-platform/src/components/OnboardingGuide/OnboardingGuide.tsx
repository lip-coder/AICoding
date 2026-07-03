import React from 'react';
import { Box, Card, CardContent, Typography, Button } from '@mui/material';
import { AutoAwesome as SparkIcon } from '@mui/icons-material';

interface OnboardingGuideProps {
  /** 点击引导按钮时的回调，通常用于跳转 /settings */
  onGoToSettings: () => void;
}

/**
 * 无模型引导卡片组件
 * 当用户尚未配置任何 AI 模型时展示，
 * 引导用户前往设置页完成模型配置。
 */
const OnboardingGuide: React.FC<OnboardingGuideProps> = ({
  onGoToSettings,
}) => {
  return (
    <Box
      className="flex items-center justify-center flex-1"
      sx={{ p: 4, minHeight: 0 }}
    >
      <Card
        elevation={0}
        sx={{
          maxWidth: 480,
          width: '100%',
          textAlign: 'center',
          borderRadius: 3,
          border: '2px dashed #d0d0d0',
          bgcolor: '#fafafa',
          py: 6,
        }}
      >
        <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* 图标 */}
          <Box
            className="flex items-center justify-center mb-4"
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #e3f2fd 0%, #e8eaf6 100%)',
            }}
          >
            <SparkIcon sx={{ fontSize: 36, color: '#0078d4' }} />
          </Box>

          {/* 标题 */}
          <Typography
            variant="h6"
            sx={{ fontWeight: 600, mb: 1, color: '#333' }}
          >
            开始 AI 对话
          </Typography>

          {/* 描述 */}
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 4, maxWidth: 320, lineHeight: 1.7 }}
          >
            尚未配置 AI 模型。请先前往设置页面添加一个大语言模型配置，即可开始 AI 驱动的开发体验。
          </Typography>

          {/* 按钮 */}
          <Button
            variant="contained"
            size="large"
            startIcon={<SparkIcon />}
            onClick={onGoToSettings}
            sx={{
              px: 4,
              py: 1.2,
              fontSize: 14,
              fontWeight: 600,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #0078d4 0%, #5c6bc0 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #006cbe 0%, #4a5ab5 100%)',
              },
            }}
          >
            配置 AI 模型
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
};

export default OnboardingGuide;
