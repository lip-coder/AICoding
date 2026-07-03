import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Typography,
  Chip,
  Divider,
  Snackbar,
  Alert,
  Tooltip,
} from '@mui/material';
import {
  AutoAwesome as SkillIcon,
  Upload as UploadIcon,
  Delete as DeleteIcon,
  Check as CheckIcon,
  KeyboardArrowDown as ArrowDownIcon,
} from '@mui/icons-material';
import type { Skill } from '../../types';
import {
  getSkills,
  deleteSkill as deleteSkillSvc,
  installSkillFromFile,
} from '../../services/skills';

export interface SkillPanelProps {
  /** 已激活的技能 ID 列表（多选） */
  activeSkillIds: string[];
  /** 切换技能激活状态 */
  onToggleSkill: (id: string) => void;
}

const SkillPanel: React.FC<SkillPanelProps> = ({
  activeSkillIds,
  onToggleSkill,
}) => {
  // 技能列表
  const [skills, setSkills] = useState<Skill[]>(getSkills);
  // 下拉菜单
  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const menuOpen = Boolean(menuAnchorEl);
  // 管理弹窗
  const [manageOpen, setManageOpen] = useState(false);
  // 上传反馈
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  // 文件输入 ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 刷新技能列表
  const refreshSkills = useCallback(() => {
    setSkills(getSkills());
  }, []);

  // 每打开管理弹窗时刷新
  useEffect(() => {
    if (manageOpen) refreshSkills();
  }, [manageOpen, refreshSkills]);

  // ===== 事件处理 =====

  const handleOpenMenu = (e: React.MouseEvent<HTMLElement>) => {
    setMenuAnchorEl(e.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
  };

  const handleToggle = (id: string) => {
    onToggleSkill(id);
    // 不关闭菜单，方便连续多选
  };

  const activeCount = activeSkillIds.length;

  // ===== 上传处理 =====

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await installSkillFromFile(file);
    if (result.success) {
      setSnackbar({
        open: true,
        message: `技能「${result.skill!.name}」安装成功`,
        severity: 'success',
      });
      refreshSkills();
    } else {
      setSnackbar({
        open: true,
        message: result.error || '安装失败',
        severity: 'error',
      });
    }

    // 重置 input，允许重复上传同名文件
    e.target.value = '';
  };

  // ===== 管理操作 =====

  const handleDeleteSkill = (id: string) => {
    deleteSkillSvc(id);
    // 如果删除的是当前激活的技能，取消激活
    if (activeSkillIds.includes(id)) {
      onToggleSkill(id);
    }
    refreshSkills();
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  return (
    <>
      {/* 技能按钮（显示激活数量） */}
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Button
          onClick={handleOpenMenu}
          size="small"
          startIcon={
            <SkillIcon
              sx={{
                fontSize: 14,
                color: activeCount > 0 ? '#0078d4' : '#5f6368',
              }}
            />
          }
          endIcon={<ArrowDownIcon sx={{ fontSize: 14 }} />}
          sx={{
            textTransform: 'none',
            color: activeCount > 0 ? '#0078d4' : '#5f6368',
            fontSize: 11,
            fontWeight: 500,
            minWidth: 'auto',
            px: 0.75,
            py: 0.25,
            '&:hover': {
              color: '#0078d4',
              bgcolor: 'transparent',
            },
          }}
        >
          {activeCount > 0 ? `技能 (${activeCount})` : '技能'}
        </Button>

        {/* 下拉菜单 */}
        <Menu
          anchorEl={menuAnchorEl}
          open={menuOpen}
          onClose={handleCloseMenu}
          anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
          transformOrigin={{ horizontal: 'left', vertical: 'top' }}
          PaperProps={{ sx: { minWidth: 240, maxHeight: 380, mt: 0.5 } }}
        >
          {/* 已安装技能列表 — 多选模式 */}
          {skills.length === 0 ? (
            <MenuItem disabled sx={{ fontSize: 12, color: '#999' }}>
              暂无已安装的技能
            </MenuItem>
          ) : (
            skills.map((skill) => {
              const isActive = activeSkillIds.includes(skill.id);
              return (
                <MenuItem
                  key={skill.id}
                  onClick={() => handleToggle(skill.id)}
                  sx={{ fontSize: 13, py: 1 }}
                >
                  <Box className="flex items-center justify-between w-full" sx={{ gap: 1 }}>
                    <Box className="flex items-center gap-1.5">
                      {isActive ? (
                        <CheckIcon sx={{ fontSize: 16, color: '#0078d4' }} />
                      ) : (
                        <Box sx={{ width: 16 }} />
                      )}
                      <Box>
                        <Typography sx={{ fontSize: 13, lineHeight: 1.3 }}>
                          {skill.name}
                        </Typography>
                        {skill.description && (
                          <Typography
                            sx={{
                              fontSize: 10,
                              color: '#999',
                              lineHeight: 1.2,
                              mt: 0.25,
                              maxWidth: 160,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {skill.description}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                    {isActive && (
                      <Typography sx={{ fontSize: 11, color: '#0078d4', whiteSpace: 'nowrap' }}>
                        已选
                      </Typography>
                    )}
                  </Box>
                </MenuItem>
              );
            })
          )}

          <Divider />

          {/* 管理技能 */}
          <MenuItem
            onClick={() => {
              handleCloseMenu();
              setManageOpen(true);
            }}
            sx={{ fontSize: 13, py: 1 }}
          >
            <UploadIcon sx={{ fontSize: 16, mr: 1, color: '#666' }} />
            管理技能
          </MenuItem>
        </Menu>
      </Box>

      {/* ===== 管理弹窗 ===== */}
      <Dialog
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>
          技能管理
        </DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          {/* 上传区域 */}
          <Box
            sx={{
              p: 2,
              mb: 2,
              border: '2px dashed #d0d0d0',
              borderRadius: 2,
              textAlign: 'center',
              bgcolor: '#fafafa',
              cursor: 'pointer',
              '&:hover': { borderColor: '#0078d4', bgcolor: '#f0f7ff' },
            }}
            onClick={handleUploadClick}
          >
            <UploadIcon sx={{ fontSize: 28, color: '#999', mb: 0.5 }} />
            <Typography sx={{ fontSize: 13, color: '#666', mb: 0.25 }}>
              点击上传技能包
            </Typography>
            <Typography sx={{ fontSize: 11, color: '#999' }}>
              支持 .zip（含 SKILL.md）或 .md 文件
            </Typography>
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,.md"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </Box>

          {/* 已安装列表 */}
          {skills.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 3 }}>
              <Typography sx={{ fontSize: 13, color: '#999' }}>
                暂无已安装的技能
              </Typography>
            </Box>
          ) : (
            <List dense disablePadding>
              {skills.map((skill) => {
                const isActive = activeSkillIds.includes(skill.id);
                return (
                  <ListItem
                    key={skill.id}
                    sx={{
                      px: 1.5,
                      py: 1,
                      borderRadius: 1,
                      mb: 0.5,
                      bgcolor: isActive ? '#f0f7ff' : 'transparent',
                      border: '1px solid',
                      borderColor: isActive ? '#0078d4' : '#e8e8e8',
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box className="flex items-center gap-1">
                          <SkillIcon sx={{ fontSize: 16, color: '#666' }} />
                          <Typography sx={{ fontSize: 13, fontWeight: 500 }}>
                            {skill.name}
                          </Typography>
                          {isActive && (
                            <Chip
                              label="已选"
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
                            color: '#999',
                            mt: 0.25,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {skill.description || '无描述'}
                        </Typography>
                      }
                    />
                    <Box className="flex items-center gap-0.5" sx={{ flexShrink: 0 }}>
                      {!isActive && (
                        <Button
                          size="small"
                          variant="text"
                          sx={{ fontSize: 11, minWidth: 'auto', px: 0.75 }}
                          onClick={() => {
                            onToggleSkill(skill.id);
                            refreshSkills();
                          }}
                        >
                          使用
                        </Button>
                      )}
                      <Tooltip title="删除技能">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteSkill(skill.id)}
                          sx={{ color: '#e53935', width: 28, height: 28 }}
                        >
                          <DeleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </ListItem>
                );
              })}
            </List>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setManageOpen(false)} color="inherit">
            关闭
          </Button>
        </DialogActions>
      </Dialog>

      {/* 提示 Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default SkillPanel;
