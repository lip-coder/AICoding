import React from 'react';
import {
  Box,
  Typography,
  TextField,
  Divider,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  Key as KeyIcon,
  Edit as EditIcon,
} from '@mui/icons-material';

interface DesignAttribute {
  name: string;
  type: string;
  isPrimary?: boolean;
}

interface DesignMethod {
  name: string;
  returnType: string;
  params: DesignAttribute[];
}

interface DesignNode {
  id: string;
  type: 'entity' | 'class' | 'interface' | 'lifeline' | 'swimlane';
  name: string;
  x: number;
  y: number;
  attributes: DesignAttribute[];
  methods?: DesignMethod[];
}

interface PropertyPanelProps {
  selectedNode: DesignNode | null;
}

const typeLabels: Record<string, string> = {
  entity: '实体',
  class: '类',
  interface: '接口',
  lifeline: '生命线',
  swimlane: '泳道',
};

const PropertyPanel: React.FC<PropertyPanelProps> = ({ selectedNode }) => {
  if (!selectedNode) {
    return (
      <Box className="h-full flex flex-col">
        <Box
          className="flex items-center px-3 h-9 flex-shrink-0"
          sx={{ borderBottom: '1px solid #e0e0e0', bgcolor: '#fafafa' }}
        >
          <Typography sx={{ fontSize: 12, fontWeight: 500, color: '#666' }}>
            属性
          </Typography>
        </Box>
        <Box className="flex-1 flex items-center justify-center">
          <Box className="text-center px-4">
            <EditIcon sx={{ fontSize: 36, color: '#ddd', mb: 1 }} />
            <Typography sx={{ fontSize: 13, color: '#999' }}>
              点击画布中的节点查看属性
            </Typography>
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <Box className="h-full flex flex-col">
      {/* Header */}
      <Box
        className="flex items-center px-3 h-9 flex-shrink-0"
        sx={{ borderBottom: '1px solid #e0e0e0', bgcolor: '#fafafa' }}
      >
        <Typography sx={{ fontSize: 12, fontWeight: 500, color: '#666' }}>
          属性
        </Typography>
        <Chip
          label={typeLabels[selectedNode.type] || selectedNode.type}
          size="small"
          sx={{
            ml: 1,
            height: 20,
            fontSize: 10,
            bgcolor: '#e3f2fd',
            color: '#1976d2',
          }}
        />
      </Box>

      {/* Properties */}
      <Box className="flex-1 overflow-y-auto light-scrollbar">
        <Box className="p-3">
          {/* Name */}
          <Box sx={{ mb: 2 }}>
            <Typography sx={{ fontSize: 11, color: '#999', mb: 0.5 }}>
              名称
            </Typography>
            <TextField
              fullWidth
              size="small"
              value={selectedNode.name}
              sx={{
                '& .MuiOutlinedInput-root': {
                  fontSize: 13,
                  '& input': { py: 0.8 },
                },
              }}
            />
          </Box>

          {/* Type */}
          <Box sx={{ mb: 2 }}>
            <Typography sx={{ fontSize: 11, color: '#999', mb: 0.5 }}>
              类型
            </Typography>
            <TextField
              fullWidth
              size="small"
              value={typeLabels[selectedNode.type] || selectedNode.type}
              disabled
              sx={{
                '& .MuiOutlinedInput-root': {
                  fontSize: 13,
                  '& input': { py: 0.8 },
                },
              }}
            />
          </Box>

          {/* Position */}
          <Box sx={{ mb: 2 }}>
            <Typography sx={{ fontSize: 11, color: '#999', mb: 0.5 }}>
              位置
            </Typography>
            <Box className="flex gap-2">
              <TextField
                size="small"
                label="X"
                value={selectedNode.x}
                disabled
                sx={{
                  flex: 1,
                  '& .MuiOutlinedInput-root': { fontSize: 12 },
                }}
              />
              <TextField
                size="small"
                label="Y"
                value={selectedNode.y}
                disabled
                sx={{
                  flex: 1,
                  '& .MuiOutlinedInput-root': { fontSize: 12 },
                }}
              />
            </Box>
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Attributes */}
          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 600,
              color: '#666',
              textTransform: 'uppercase',
              mb: 1,
            }}
          >
            字段列表
          </Typography>

          {selectedNode.attributes.length === 0 ? (
            <Typography sx={{ fontSize: 12, color: '#999', fontStyle: 'italic' }}>
              暂无字段
            </Typography>
          ) : (
            <TableContainer sx={{ bgcolor: 'transparent' }}>
              <Table size="small" padding="none">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontSize: 10, color: '#999', py: 0.5, border: 'none' }}>
                      字段名
                    </TableCell>
                    <TableCell sx={{ fontSize: 10, color: '#999', py: 0.5, border: 'none' }}>
                      类型
                    </TableCell>
                    <TableCell sx={{ fontSize: 10, color: '#999', py: 0.5, border: 'none', width: 30 }}>
                      主键
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedNode.attributes.map((attr, idx) => (
                    <TableRow
                      key={attr.name}
                      sx={{
                        '&:hover': { bgcolor: '#f5f5f5' },
                      }}
                    >
                      <TableCell
                        sx={{
                          fontSize: 12,
                          py: 0.5,
                          border: 'none',
                          color: '#333',
                          fontWeight: attr.isPrimary ? 600 : 400,
                        }}
                      >
                        {attr.name}
                      </TableCell>
                      <TableCell
                        sx={{
                          fontSize: 11,
                          py: 0.5,
                          border: 'none',
                          color: '#666',
                          fontFamily: 'monospace',
                        }}
                      >
                        {attr.type}
                      </TableCell>
                      <TableCell sx={{ py: 0.5, border: 'none' }}>
                        {attr.isPrimary && (
                          <KeyIcon sx={{ fontSize: 14, color: '#FBC02D' }} />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Methods for class/interface */}
          {selectedNode.methods && selectedNode.methods.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#666',
                  textTransform: 'uppercase',
                  mb: 1,
                }}
              >
                方法列表
              </Typography>
              {selectedNode.methods.map((method) => (
                <Box key={method.name} sx={{ mb: 1 }}>
                  <Typography sx={{ fontSize: 12, color: '#333', fontFamily: 'monospace' }}>
                    {method.name}({method.params.map((p) => `${p.name}: ${p.type}`).join(', ')}): {method.returnType}
                  </Typography>
                </Box>
              ))}
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default PropertyPanel;
