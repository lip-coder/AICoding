/**
 * 树形文件条目递归组件
 */
import React from 'react';
import { Box, List, ListItemButton, Typography } from '@mui/material';
import { Folder as FolderIcon, InsertDriveFile as FileIcon } from '@mui/icons-material';
import type { FileEntry } from '../../types';

interface TreeItemProps {
  entry: FileEntry;
  depth: number;
  wsId: string;
  expandedDirs: Record<string, FileEntry[] | null>;
  onToggleDir?: (wsId: string, dirPath: string) => void;
  onFileOpen: (entry: FileEntry) => void;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry, wsId: string) => void;
}

const TreeItemComponent: React.FC<TreeItemProps> = ({
  entry, depth, wsId, expandedDirs,
  onToggleDir, onFileOpen, onContextMenu,
}) => {
  const isDir = entry.isDirectory;
  const isExpanded = isDir && entry.path in expandedDirs;
  const children = isExpanded ? expandedDirs[entry.path] : null;
  const isLoading = isExpanded && children === null;

  return (
    <>
      <ListItemButton
        onClick={() => {
          if (isDir) onToggleDir?.(wsId, entry.path);
          else onFileOpen(entry);
        }}
        onContextMenu={(e) => onContextMenu(e, entry, wsId)}
        sx={{
          py: 0.4, pl: 1.5 + depth * 1.5, pr: 1,
          '&:hover': { bgcolor: 'rgba(255,0,255,0.08)' },
          color: '#c0c0e0', fontSize: 12,
        }}
      >
        {isDir ? (
          <Box sx={{ mr: 0.5, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <Box component="span" sx={{ fontSize: 10, color: '#999', width: 14, textAlign: 'center' }}>
              {isLoading ? '⏳' : isExpanded ? '▼' : '▶'}
            </Box>
          </Box>
        ) : (
          <Box sx={{ width: 18, flexShrink: 0 }} />
        )}
        {isDir ? (
          <FolderIcon sx={{ fontSize: 14, color: '#f5a623', mr: 1, flexShrink: 0 }} />
        ) : (
          <FileIcon sx={{ fontSize: 14, color: '#666', mr: 1, flexShrink: 0 }} />
        )}
        <Typography sx={{
          fontSize: 12, color: '#c0c0e0',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {entry.name}
        </Typography>
      </ListItemButton>
      {isExpanded && children && children.length > 0 && (
        <List disablePadding>
          {children.map((child) => (
            <TreeItemComponent
              key={child.path}
              entry={child}
              depth={depth + 1}
              wsId={wsId}
              expandedDirs={expandedDirs}
              onToggleDir={onToggleDir}
              onFileOpen={onFileOpen}
              onContextMenu={onContextMenu}
            />
          ))}
        </List>
      )}
      {isExpanded && children && children.length === 0 && (
        <Typography sx={{ fontSize: 10, color: '#999', pl: 4 + depth * 1.5, py: 0.5 }}>
          空文件夹
        </Typography>
      )}
    </>
  );
};

export default TreeItemComponent;
