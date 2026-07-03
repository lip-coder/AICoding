import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Menu, MenuItem, Divider, Typography, Box } from '@mui/material';
import {
  ArrowDropDown as ArrowDropDownIcon,
  Settings as SettingsIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import { useLLMContext } from '../../contexts/LLMContext';

/**
 * 模型选择下拉按钮组件
 * 从 LLMContext 读取配置列表和激活状态，
 * 支持切换模型和跳转设置页。
 */
const ModelSelector: React.FC = () => {
  const navigate = useNavigate();
  const { activeConfig, hasConfig, state, setActive } = useLLMContext();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open: boolean = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (!hasConfig) {
      // 无配置时直接跳转设置页
      navigate('/settings');
      return;
    }
    setAnchorEl(event.currentTarget);
  };

  const handleClose = (): void => {
    setAnchorEl(null);
  };

  const handleSelectModel = (id: string): void => {
    setActive(id);
    handleClose();
  };

  const handleConfigMore = (): void => {
    handleClose();
    navigate('/settings');
  };

  return (
    <Box>
      <Button
        onClick={handleClick}
        size="small"
        variant="outlined"
        endIcon={<ArrowDropDownIcon />}
        sx={{
          fontSize: 12,
          py: 0.5,
          px: 1.5,
          textTransform: 'none',
          borderColor: '#d0d0d0',
          color: hasConfig ? '#333' : '#999',
          '&:hover': {
            borderColor: '#0078d4',
            bgcolor: '#f0f7ff',
          },
        }}
      >
        {hasConfig && activeConfig ? activeConfig.name : '请配置模型'}
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        PaperProps={{
          sx: { minWidth: 200, mt: 0.5 },
        }}
      >
        {state.configs.map((config) => {
          const isActive: boolean = config.id === state.activeId;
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
                  {isActive && (
                    <CheckIcon sx={{ fontSize: 16, color: '#0078d4' }} />
                  )}
                  {!isActive && <Box sx={{ width: 16 }} />}
                  <Typography sx={{ fontSize: 13 }}>{config.name}</Typography>
                </Box>
                {isActive && (
                  <Typography sx={{ fontSize: 11, color: '#0078d4' }}>
                    使用中
                  </Typography>
                )}
              </Box>
            </MenuItem>
          );
        })}

        {state.configs.length > 0 && <Divider />}

        <MenuItem onClick={handleConfigMore} sx={{ fontSize: 13, py: 1 }}>
          <SettingsIcon sx={{ fontSize: 16, mr: 1, color: '#666' }} />
          配置更多…
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default ModelSelector;
