/**
 * 项目侧边栏 - 支持多工作区并列
 *
 * 每个工作区是一个可折叠的区块，展开后显示文件树。
 * 支持新建/删除/重命名文件和文件夹（右键菜单）。
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  Box, Typography, IconButton, Tooltip, Button,
  List, ListItemButton, Menu, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Snackbar, Alert, Collapse,
} from '@mui/material';
import {
  ChevronLeft as CollapseIcon, ChevronRight as ExpandIcon,
  Add as AddIcon, Folder as FolderIcon, FolderOpen as FolderOpenIcon,
  InsertDriveFile as FileIcon, ExpandMore, ChevronRight,
  CreateNewFolder as NewFolderIcon, NoteAdd as NewFileIcon,
  Delete as DeleteIcon, DriveFileRenameOutline as RenameIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import type { Project } from '../../types';
import type { Workspace, FileEntry } from '../../types';
import { createDir, createFile, deleteEntry, renameEntry, readFile } from '../../services/fileSystem';
import TreeItemComponent from './TreeItem';

interface ProjectSidebarProps {
  projects: Project[];
  collapsed: boolean;
  onToggle: () => void;
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  /** 工作区列表 */
  workspaces: Workspace[];
  /** 是否 Electron 模式 */
  isElectron?: boolean;
  /** 添加工作区 */
  onAddWorkspace?: () => void;
  /** 切换展开/折叠 */
  onToggleWorkspace?: (wsId: string) => void;
  /** 删除工作区 */
  onRemoveWorkspace?: (wsId: string) => void;
  /** 展开/折叠文件夹（内联树形） */
  onToggleDir?: (wsId: string, dirPath: string) => void;
  /** 返回上级 */
  onGoBack?: (wsId: string) => void;
  /** 刷新工作区 */
  onRefreshWorkspace?: (wsId: string) => void;
  /** 打开文件 */
  onFileOpen?: (filePath: string, fileName: string) => void;
}

const COLLAPSED_WIDTH = 48;
const EXPANDED_WIDTH = 280;

const ProjectSidebar: React.FC<ProjectSidebarProps> = ({
  projects, collapsed, onToggle, onSelectProject, onNewProject,
  workspaces, isElectron: isElectronMode = false,
  onAddWorkspace, onToggleWorkspace, onRemoveWorkspace,
  onToggleDir, onGoBack, onRefreshWorkspace, onFileOpen,
}) => {
  // 当折叠时用固定小宽度，展开时用可拖拽宽度

  // 右键菜单
  const [contextMenu, setContextMenu] = useState<{
    mouseX: number; mouseY: number; entry: FileEntry; wsId: string;
  } | null>(null);

  // 新建弹窗
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createWsId, setCreateWsId] = useState('');
  const [createType, setCreateType] = useState<'file' | 'folder'>('file');
  const [createName, setCreateName] = useState('');

  // 重命名弹窗
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameEntry_, setRenameEntry_] = useState<FileEntry | null>(null);
  const [renameName, setRenameName] = useState('');

  // 操作反馈
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>(
    { open: false, message: '', severity: 'success' }
  );

  const MIN_WIDTH = 180;
  const MAX_WIDTH = 600;
  const [dragWidth, setDragWidth] = useState(EXPANDED_WIDTH);
  const [isDragging, setIsDragging] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const width = collapsed ? COLLAPSED_WIDTH : Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, dragWidth));

  // 拖拽逻辑
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !sidebarRef.current) return;
      const newWidth = e.clientX - sidebarRef.current.getBoundingClientRect().left;
      setDragWidth(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, newWidth)));
    };
    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, entry: FileEntry, wsId: string) => {
    e.preventDefault();
    setContextMenu({ mouseX: e.clientX, mouseY: e.clientY, entry, wsId });
  }, []);

  const handleCloseContextMenu = () => setContextMenu(null);

  const handleCreateOpen = (wsId: string, type: 'file' | 'folder') => {
    setCreateWsId(wsId);
    setCreateType(type);
    setCreateName('');
    setCreateDialogOpen(true);
    handleCloseContextMenu();
  };

  const handleCreateConfirm = async () => {
    if (!createName.trim() || !createWsId) return;
    const dir = getWorkspaceDir(createWsId);
    if (!dir) return;
    const targetPath = dir + '/' + createName.trim();
    const result = createType === 'folder' ? await createDir(targetPath) : await createFile(targetPath);
    setCreateDialogOpen(false);
    if (result?.error) {
      setSnackbar({ open: true, message: `创建失败：${result.error}`, severity: 'error' });
    } else {
      setSnackbar({ open: true, message: `已创建${createType === 'folder' ? '文件夹' : '文件'}`, severity: 'success' });
      onRefreshWorkspace?.(createWsId);
    }
  };

  const handleRenameOpen = (entry: FileEntry) => {
    setRenameEntry_(entry);
    setRenameName(entry.name);
    setRenameDialogOpen(true);
    handleCloseContextMenu();
  };

  const handleRenameConfirm = async () => {
    if (!renameName.trim() || !renameEntry_) return;
    const dir = renameEntry_.path.substring(0, renameEntry_.path.lastIndexOf('/'));
    const result = await renameEntry(renameEntry_.path, dir + '/' + renameName.trim());
    setRenameDialogOpen(false);
    if (result?.error) {
      setSnackbar({ open: true, message: `重命名失败：${result.error}`, severity: 'error' });
    } else {
      setSnackbar({ open: true, message: `已重命名为 ${renameName.trim()}`, severity: 'success' });
      // 刷新所在工作区
      const entryWs = workspaces.find((w) => renameEntry_.path.startsWith(w.path));
      if (entryWs) onRefreshWorkspace?.(entryWs.id);
    }
  };

  const handleDelete = async (entry: FileEntry, wsId: string) => {
    const result = await deleteEntry(entry.path);
    handleCloseContextMenu();
    if (result?.error) {
      setSnackbar({ open: true, message: `删除失败：${result.error}`, severity: 'error' });
    } else {
      setSnackbar({ open: true, message: `已删除 ${entry.name}`, severity: 'success' });
      onRefreshWorkspace?.(wsId);
    }
  };

  const handleFileClick = (entry: FileEntry) => {
    if (entry.isDirectory) return;
    readFile(entry.path).then((r) => {
      if (r.content !== undefined) {
        onFileOpen?.(entry.path, entry.name);
      } else if (r.error) {
        setSnackbar({ open: true, message: `读取失败：${r.error}`, severity: 'error' });
      }
    });
  };

  return (
    <Box ref={sidebarRef} sx={{
      width, minWidth: width, maxWidth: width, height: '100%',
      display: 'flex', flexDirection: 'column', position: 'relative',
      bgcolor: 'rgba(12,12,22,0.95)', borderRight: '1px solid rgba(255,0,255,0.15)',
      boxShadow: 'inset -5px 0 15px rgba(0,0,0,0.3)',
      transition: isDragging ? 'none' : 'width 200ms ease', overflow: 'hidden',
    }}>
      {/* 拖拽手柄 */}
      <Box
        onMouseDown={handleDragStart}
        sx={{
          position: 'absolute', right: 0, top: 0, bottom: 0, width: 4, zIndex: 10,
          cursor: 'col-resize',
          '&:hover': { bgcolor: '#ff00ff', boxShadow: '0 0 10px #ff00ff' },
          '&:active': { bgcolor: '#ff00ff', boxShadow: '0 0 10px #ff00ff' },
        }}
      />
      {/* 顶部标题栏 */}
      <Box className="flex items-center justify-between flex-shrink-0"
        sx={{ height: 48, px: collapsed ? 0.5 : 1.5, borderBottom: '1px solid rgba(255,0,255,0.15)' }}>
        {!collapsed && (
          <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#e0e0ff', whiteSpace: 'nowrap', fontFamily: '"Orbitron",monospace', letterSpacing: '0.1em' }}>
            &gt;&gt; 空间
          </Typography>
        )}
        <IconButton size="small" onClick={onToggle} sx={{ ml: collapsed ? 'auto' : 0 }}>
          {collapsed ? <ExpandIcon sx={{ fontSize: 18 }} /> : <CollapseIcon sx={{ fontSize: 18 }} />}
        </IconButton>
      </Box>

      {/* 工作区列表 */}
      <Box className="flex-1" sx={{ overflowY: 'auto', overflowX: 'hidden', py: 0.5 }}>
        {collapsed ? (
          /* 折叠态：显示首字母 */
          workspaces.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 3 }}>
              <Typography sx={{ fontSize: 10, color: '#ccc' }}>—</Typography>
            </Box>
          ) : (
            workspaces.map((ws) => (
              <Tooltip key={ws.id} title={ws.name} placement="right" arrow>
                <ListItemButton sx={{ justifyContent: 'center', py: 1, px: 0 }}>
                  <FolderIcon sx={{ fontSize: 18, color: '#f5a623' }} />
                </ListItemButton>
              </Tooltip>
            ))
          )
        ) : !isElectronMode ? (
          /* 浏览器模式：Mock 项目列表 */
          /* ...keeping mock projects for browser mode... */
          <Box>
            {projects.map((project) => (
              <ListItemButton key={project.id} onClick={() => onSelectProject(project.id)}
                sx={{ py: 1, px: 1.5, flexDirection: 'column', alignItems: 'flex-start',
                  borderBottom: '1px solid #f5f5f5', '&:hover': { bgcolor: '#f0f7ff' } }}>
                <Box className="flex items-center gap-1.5 w-full">
                  <FolderIcon sx={{ fontSize: 14, color: '#0078d4' }} />
                  <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: '#333', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {project.name}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 10, color: '#999', mt: 0.3, ml: 3 }}>
                  {project.techStack.join(' · ')}
                </Typography>
              </ListItemButton>
            ))}
            <Button fullWidth variant="outlined" size="small" startIcon={<AddIcon />}
              onClick={onNewProject}
              sx={{ fontSize: 12, py: 0.8, textTransform: 'none', borderColor: '#d0d0d0', color: '#333', mx: 1, mt: 1,
                '&:hover': { borderColor: '#0078d4', bgcolor: '#f0f7ff' } }}>
              新建项目
            </Button>
          </Box>
        ) : workspaces.length === 0 ? (
          /* Electron 模式无工作区：引导 */
          <Box className="flex flex-col items-center justify-center" sx={{ py: 5, px: 2 }}>
            <FolderOpenIcon sx={{ fontSize: 36, color: '#ccc', mb: 1.5 }} />
            <Typography sx={{ fontSize: 12, color: '#888', mb: 0.5 }}>打开一个本地文件夹</Typography>
            <Typography sx={{ fontSize: 10, color: '#aaa', mb: 2, textAlign: 'center' }}>
              选择工作区后可在本地读写文件
            </Typography>
            <Button variant="outlined" size="small" startIcon={<FolderOpenIcon />}
              onClick={onAddWorkspace}
              sx={{ fontSize: 11, textTransform: 'none', borderColor: '#0078d4', color: '#0078d4',
                '&:hover': { bgcolor: '#f0f7ff' } }}>
              打开文件夹
            </Button>
          </Box>
        ) : (
          /* 多工作区列表 */
          <Box>
            {workspaces.map((ws) => (
              <Box key={ws.id} sx={{ borderBottom: '1px solid #f0f0f0' }}>
                {/* 工作区头部 */}
                <Box
                  className="flex items-center"
                  sx={{
                    height: 36, px: 1, cursor: 'pointer',
                    bgcolor: ws.expanded ? '#f8f9fa' : 'transparent',
                    '&:hover': { bgcolor: '#f0f4ff' },
                  }}
                  onClick={() => onToggleWorkspace?.(ws.id)}
                >
                  <IconButton size="small" sx={{ width: 20, height: 20, mr: 0.5 }}>
                    {ws.expanded ? <ExpandMore sx={{ fontSize: 16 }} /> : <ChevronRight sx={{ fontSize: 16 }} />}
                  </IconButton>
                  <FolderIcon sx={{ fontSize: 14, color: '#f5a623', mr: 0.75, flexShrink: 0 }} />
                  <Typography sx={{
                    flex: 1, fontSize: 12, fontWeight: 600, color: '#333',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {ws.name}
                  </Typography>
                  <Box className="flex items-center" sx={{ gap: 0.25 }}
                    onClick={(e) => e.stopPropagation()}>
                    <Tooltip title="新建文件/文件夹" arrow>
                      <IconButton size="small" sx={{ width: 22, height: 22 }}
                        onClick={() => handleCreateOpen(ws.id, 'file')}>
                        <AddIcon sx={{ fontSize: 14 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="删除工作区" arrow>
                      <IconButton size="small" sx={{ width: 22, height: 22 }}
                        onClick={() => onRemoveWorkspace?.(ws.id)}>
                        <CloseIcon sx={{ fontSize: 14, color: '#999' }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                {/* 文件树 */}
                <Collapse in={ws.expanded} timeout="auto" unmountOnExit>
                  {/* 导航栏 */}
                  <Box sx={{ display: 'flex', gap: 0.5, px: 1, mb: 0.25 }}>
                    {onGoBack && ws.dirStack.length > 1 && (
                      <Button size="small" onClick={() => onGoBack?.(ws.id)}
                        sx={{ fontSize: 10, minWidth: 'auto', px: 0.6, textTransform: 'none' }}>
                        ← 返回
                      </Button>
                    )}
                    <Button size="small" onClick={() => onRefreshWorkspace?.(ws.id)}
                      sx={{ fontSize: 10, minWidth: 'auto', px: 0.6, textTransform: 'none', ml: 'auto' }}>
                      刷新
                    </Button>
                  </Box>

                  {ws.entries.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 2 }}>
                      <Typography sx={{ fontSize: 11, color: '#999' }}>空文件夹</Typography>
                    </Box>
                  ) : (
                    <List disablePadding>
                      {ws.entries.map((entry) => (
                        <TreeItemComponent
                          key={entry.path}
                          entry={entry}
                          depth={0}
                          wsId={ws.id}
                          expandedDirs={ws.expandedDirs}
                          onToggleDir={onToggleDir}
                          onFileOpen={handleFileClick}
                          onContextMenu={handleContextMenu}
                        />
                      ))}
                    </List>
                  )}
                </Collapse>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* 底部 */}
      <Box className="flex-shrink-0" sx={{ borderTop: '1px solid #e0e0e0', p: collapsed ? 0.5 : 1 }}>
        {collapsed ? (
          <Tooltip title="添加工作空间" placement="right" arrow>
            <IconButton size="small" onClick={onAddWorkspace}
              sx={{ mx: 'auto', display: 'block', color: '#0078d4' }}>
              <FolderOpenIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        ) : isElectronMode ? (
          <Button fullWidth variant="outlined" size="small" startIcon={<AddIcon />}
            onClick={onAddWorkspace}
            sx={{ fontSize: 11, py: 0.8, textTransform: 'none', borderColor: '#d0d0d0', color: '#333',
              '&:hover': { borderColor: '#0078d4', bgcolor: '#f0f7ff' } }}>
            添加工作空间
          </Button>
        ) : (
          <Button fullWidth variant="outlined" size="small" startIcon={<AddIcon />}
            onClick={onNewProject}
            sx={{ fontSize: 12, py: 0.8, textTransform: 'none', borderColor: '#d0d0d0', color: '#333',
              '&:hover': { borderColor: '#0078d4', bgcolor: '#f0f7ff' } }}>
            新建项目
          </Button>
        )}
      </Box>

      {/* ===== 右键菜单 ===== */}
      <Menu
        open={contextMenu !== null}
        onClose={handleCloseContextMenu}
        anchorReference="anchorPosition"
        anchorPosition={contextMenu ? { top: contextMenu.mouseY, left: contextMenu.mouseX } : undefined}
      >
        {contextMenu?.entry.isDirectory && (
          <MenuItem onClick={() => handleCreateOpen(contextMenu.wsId, 'folder')} dense sx={{ fontSize: 12 }}>
            <NewFolderIcon sx={{ fontSize: 14, mr: 1 }} />新建文件夹
          </MenuItem>
        )}
        {contextMenu?.entry.isDirectory && (
          <MenuItem onClick={() => handleCreateOpen(contextMenu.wsId, 'file')} dense sx={{ fontSize: 12 }}>
            <NewFileIcon sx={{ fontSize: 14, mr: 1 }} />新建文件
          </MenuItem>
        )}
        {!contextMenu?.entry.isDirectory && (
          <MenuItem onClick={() => contextMenu && handleFileClick(contextMenu.entry)} dense sx={{ fontSize: 12 }}>
            <FileIcon sx={{ fontSize: 14, mr: 1 }} />打开
          </MenuItem>
        )}
        <MenuItem onClick={() => contextMenu && handleRenameOpen(contextMenu.entry)} dense sx={{ fontSize: 12 }}>
          <RenameIcon sx={{ fontSize: 14, mr: 1 }} />重命名
        </MenuItem>
        <MenuItem onClick={() => contextMenu && handleDelete(contextMenu.entry, contextMenu.wsId)}
          dense sx={{ fontSize: 12, color: '#e53935' }}>
          <DeleteIcon sx={{ fontSize: 14, mr: 1 }} />删除
        </MenuItem>
      </Menu>

      {/* 新建弹窗 */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}>
        <DialogTitle sx={{ fontWeight: 600, pb: 1, fontSize: 15 }}>
          新建{createType === 'folder' ? '文件夹' : '文件'}
        </DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth size="small"
            placeholder={createType === 'folder' ? '文件夹名称' : '文件名（含扩展名）'}
            value={createName} onChange={(e) => setCreateName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleCreateConfirm(); }}
            sx={{ mt: 0.5 }} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setCreateDialogOpen(false)} color="inherit" sx={{ fontSize: 12 }}>取消</Button>
          <Button variant="contained" onClick={handleCreateConfirm} disabled={!createName.trim()} sx={{ fontSize: 12 }}>创建</Button>
        </DialogActions>
      </Dialog>

      {/* 重命名弹窗 */}
      <Dialog open={renameDialogOpen} onClose={() => setRenameDialogOpen(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}>
        <DialogTitle sx={{ fontWeight: 600, pb: 1, fontSize: 15 }}>重命名</DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth size="small"
            value={renameName} onChange={(e) => setRenameName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleRenameConfirm(); }}
            sx={{ mt: 0.5 }} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setRenameDialogOpen(false)} color="inherit" sx={{ fontSize: 12 }}>取消</Button>
          <Button variant="contained" onClick={handleRenameConfirm} disabled={!renameName.trim()} sx={{ fontSize: 12 }}>确认</Button>
        </DialogActions>
      </Dialog>

      {/* 反馈 */}
      <Snackbar open={snackbar.open} autoHideDuration={3000}
        onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
          severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ProjectSidebar;
