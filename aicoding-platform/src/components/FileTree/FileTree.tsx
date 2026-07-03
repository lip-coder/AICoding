import React, { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Collapse,
} from '@mui/material';
import {
  ChevronRight as ChevronRightIcon,
  ExpandMore as ExpandMoreIcon,
  InsertDriveFile as FileIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
} from '@mui/icons-material';

interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
}

const mockFileTree: FileNode[] = [
  {
    id: 'src',
    name: 'src',
    type: 'folder',
    children: [
      {
        id: 'components',
        name: 'components',
        type: 'folder',
        children: [
          { id: 'header-tsx', name: 'Header.tsx', type: 'file' },
          { id: 'footer-tsx', name: 'Footer.tsx', type: 'file' },
          { id: 'sidebar-tsx', name: 'Sidebar.tsx', type: 'file' },
        ],
      },
      {
        id: 'pages',
        name: 'pages',
        type: 'folder',
        children: [
          { id: 'home-tsx', name: 'Home.tsx', type: 'file' },
          { id: 'about-tsx', name: 'About.tsx', type: 'file' },
          { id: 'login-tsx', name: 'Login.tsx', type: 'file' },
        ],
      },
      {
        id: 'hooks',
        name: 'hooks',
        type: 'folder',
        children: [
          { id: 'use-auth-ts', name: 'useAuth.ts', type: 'file' },
          { id: 'use-api-ts', name: 'useApi.ts', type: 'file' },
        ],
      },
      {
        id: 'utils',
        name: 'utils',
        type: 'folder',
        children: [
          { id: 'format-ts', name: 'format.ts', type: 'file' },
          { id: 'api-ts', name: 'api.ts', type: 'file' },
        ],
      },
      {
        id: 'styles',
        name: 'styles',
        type: 'folder',
        children: [
          { id: 'global-css', name: 'global.css', type: 'file' },
          { id: 'theme-ts', name: 'theme.ts', type: 'file' },
        ],
      },
      { id: 'app-tsx', name: 'App.tsx', type: 'file' },
      { id: 'main-tsx', name: 'main.tsx', type: 'file' },
      { id: 'vite-env-d-ts', name: 'vite-env.d.ts', type: 'file' },
    ],
  },
  {
    id: 'public',
    name: 'public',
    type: 'folder',
    children: [
      { id: 'vite-svg', name: 'vite.svg', type: 'file' },
      { id: 'favicon-ico', name: 'favicon.ico', type: 'file' },
    ],
  },
  { id: 'package-json', name: 'package.json', type: 'file' },
  { id: 'tsconfig-json', name: 'tsconfig.json', type: 'file' },
  { id: 'vite-config-ts', name: 'vite.config.ts', type: 'file' },
  { id: 'tailwind-config-ts', name: 'tailwind.config.ts', type: 'file' },
  { id: 'readme-md', name: 'README.md', type: 'file' },
  { id: 'gitignore', name: '.gitignore', type: 'file' },
];

const getFileIconColor = (fileName: string): string => {
  if (fileName.endsWith('.tsx')) return '#61DAFB';
  if (fileName.endsWith('.ts')) return '#3178C6';
  if (fileName.endsWith('.css')) return '#42A5F5';
  if (fileName.endsWith('.json')) return '#FBC02D';
  if (fileName.endsWith('.md')) return '#81C784';
  if (fileName.endsWith('.svg') || fileName.endsWith('.ico')) return '#FF8A65';
  return '#999';
};

interface FileTreeProps {
  onSelectFile: (fileName: string) => void;
}

interface TreeNodeProps {
  node: FileNode;
  depth: number;
  onSelectFile: (fileName: string) => void;
  selectedFileId: string | null;
  onSelectFileId: (id: string) => void;
}

const TreeNode: React.FC<TreeNodeProps> = ({
  node,
  depth,
  onSelectFile,
  selectedFileId,
  onSelectFileId,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(
    node.type === 'folder' && depth === 0
  );

  const handleClick = (): void => {
    if (node.type === 'folder') {
      setIsExpanded(!isExpanded);
    } else {
      // Build the full path
      onSelectFileId(node.id);
      // The full path lookup will happen in the parent
      onSelectFile(node.name);
    }
  };

  const isSelected = selectedFileId === node.id;

  return (
    <Box>
      <Box
        className="flex items-center cursor-pointer"
        sx={{
          height: 28,
          pl: 1 + depth * 16,
          pr: 1,
          bgcolor: isSelected ? 'rgba(0,120,212,0.2)' : 'transparent',
          borderLeft: isSelected ? '2px solid #0078d4' : '2px solid transparent',
          '&:hover': {
            bgcolor: isSelected
              ? 'rgba(0,120,212,0.25)'
              : 'rgba(255,255,255,0.05)',
          },
        }}
        onClick={handleClick}
      >
        {/* Expand/Collapse icon for folders */}
        {node.type === 'folder' ? (
          <Box className="flex items-center justify-center" sx={{ width: 16, mr: 0.3 }}>
            {isExpanded ? (
              <ExpandMoreIcon sx={{ fontSize: 14, color: '#999' }} />
            ) : (
              <ChevronRightIcon sx={{ fontSize: 14, color: '#999' }} />
            )}
          </Box>
        ) : (
          <Box sx={{ width: 16, mr: 0.3 }} />
        )}

        {/* File/Folder Icon */}
        {node.type === 'folder' ? (
          isExpanded ? (
            <FolderOpenIcon sx={{ fontSize: 16, color: '#dcb67a', mr: 0.8 }} />
          ) : (
            <FolderIcon sx={{ fontSize: 16, color: '#dcb67a', mr: 0.8 }} />
          )
        ) : (
          <FileIcon
            sx={{
              fontSize: 16,
              color: getFileIconColor(node.name),
              mr: 0.8,
            }}
          />
        )}

        {/* Name */}
        <Typography
          sx={{
            fontSize: 12.5,
            color: isSelected ? '#fff' : '#cccccc',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {node.name}
        </Typography>
      </Box>

      {/* Children */}
      {node.type === 'folder' && node.children && (
        <Collapse in={isExpanded}>
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              onSelectFile={onSelectFile}
              selectedFileId={selectedFileId}
              onSelectFileId={onSelectFileId}
            />
          ))}
        </Collapse>
      )}
    </Box>
  );
};

const FileTree: React.FC<FileTreeProps> = ({ onSelectFile }) => {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  const handleSelectFileId = (id: string): void => {
    setSelectedFileId(id);
  };

  const handleSelectFile = (fileName: string): void => {
    // Search the tree for the full path
    const findPath = (
      nodes: FileNode[],
      target: string,
      path: string = ''
    ): string | null => {
      for (const node of nodes) {
        const currentPath = path ? `${path}/${node.name}` : node.name;
        if (node.name === target && node.type === 'file') {
          return currentPath;
        }
        if (node.children) {
          const found = findPath(node.children, target, currentPath);
          if (found) return found;
        }
      }
      return null;
    };

    const fullPath = findPath(mockFileTree, fileName, '');
    if (fullPath) {
      onSelectFile(fullPath);
    }
  };

  return (
    <Box className="py-2">
      {/* Section Title */}
      <Box
        className="flex items-center justify-between px-4 py-1"
        sx={{ mb: 0.5 }}
      >
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 600,
            color: '#888',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          文件资源管理器
        </Typography>
      </Box>

      {/* Tree */}
      {mockFileTree.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          depth={0}
          onSelectFile={handleSelectFile}
          selectedFileId={selectedFileId}
          onSelectFileId={handleSelectFileId}
        />
      ))}
    </Box>
  );
};

export default FileTree;
