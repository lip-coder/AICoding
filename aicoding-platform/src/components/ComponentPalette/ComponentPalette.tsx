import React, { useState } from 'react';
import {
  Box,
  Typography,
  Collapse,
  Paper,
} from '@mui/material';
import {
  ChevronRight as ChevronRightIcon,
  ExpandMore as ExpandMoreIcon,
  AccountTree as ERIcon,
  DataObject as ClassIcon,
  Schema as UMLIcon,
  DragIndicator as DragIcon,
} from '@mui/icons-material';

interface PaletteCategory {
  id: string;
  name: string;
  icon: React.ReactNode;
  items: PaletteItem[];
}

interface PaletteItem {
  id: string;
  name: string;
  description: string;
}

const paletteCategories: PaletteCategory[] = [
  {
    id: 'er',
    name: 'ER 图组件',
    icon: <ERIcon sx={{ fontSize: 16, color: '#5c6bc0' }} />,
    items: [
      { id: 'er-entity', name: '实体', description: '数据库表或实体对象' },
      { id: 'er-attribute', name: '属性', description: '实体的字段或列' },
      { id: 'er-relation', name: '关系', description: '实体之间的关联线' },
      { id: 'er-primary-key', name: '主键', description: '唯一标识属性' },
      { id: 'er-foreign-key', name: '外键', description: '引用其他实体的属性' },
    ],
  },
  {
    id: 'class',
    name: '类图组件',
    icon: <ClassIcon sx={{ fontSize: 16, color: '#e69138' }} />,
    items: [
      { id: 'class-class', name: '类', description: '面向对象类定义' },
      { id: 'class-interface', name: '接口', description: '接口定义' },
      { id: 'class-abstract', name: '抽象类', description: '抽象类定义' },
      { id: 'class-inherit', name: '继承', description: '类之间的继承关系' },
      { id: 'class-implement', name: '实现', description: '接口实现关系' },
    ],
  },
  {
    id: 'uml',
    name: 'UML 组件',
    icon: <UMLIcon sx={{ fontSize: 16, color: '#6aa84f' }} />,
    items: [
      { id: 'uml-lifeline', name: '生命线', description: '时序图参与者' },
      { id: 'uml-message', name: '消息', description: '时序图消息传递' },
      { id: 'uml-swimlane', name: '泳道', description: '活动图泳道分区' },
      { id: 'uml-activity', name: '活动', description: '活动图中的动作节点' },
      { id: 'uml-decision', name: '决策', description: '分支决策菱形节点' },
    ],
  },
];

const ComponentPalette: React.FC = () => {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    er: true,
    class: false,
    uml: false,
  });

  const toggleCategory = (id: string): void => {
    setExpandedCategories((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <Box className="py-2">
      {/* Title */}
      <Box className="flex items-center px-3 py-1 mb-1">
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 600,
            color: '#888',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          组件库
        </Typography>
      </Box>

      {/* Categories */}
      {paletteCategories.map((category) => (
        <Box key={category.id}>
          {/* Category Header */}
          <Box
            className="flex items-center px-2 py-1 cursor-pointer"
            sx={{
              '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' },
            }}
            onClick={() => toggleCategory(category.id)}
          >
            <Box className="flex items-center justify-center" sx={{ width: 16 }}>
              {expandedCategories[category.id] ? (
                <ExpandMoreIcon sx={{ fontSize: 14, color: '#999' }} />
              ) : (
                <ChevronRightIcon sx={{ fontSize: 14, color: '#999' }} />
              )}
            </Box>
            <Box className="flex items-center gap-1.5 ml-1">
              {category.icon}
              <Typography sx={{ fontSize: 12, color: '#ccc', fontWeight: 500 }}>
                {category.name}
              </Typography>
            </Box>
          </Box>

          {/* Category Items */}
          <Collapse in={expandedCategories[category.id]}>
            <Box className="pl-4 pr-2 pb-1">
              {category.items.map((item) => (
                <Paper
                  key={item.id}
                  elevation={0}
                  className="flex items-center gap-2 px-2 py-1.5 mb-0.5 cursor-grab"
                  sx={{
                    bgcolor: 'transparent',
                    borderRadius: 1,
                    border: '1px solid transparent',
                    '&:hover': {
                      bgcolor: 'rgba(255,255,255,0.05)',
                      border: '1px solid #444',
                    },
                    '&:active': {
                      cursor: 'grabbing',
                      bgcolor: 'rgba(0,120,212,0.15)',
                      border: '1px solid #0078d4',
                    },
                  }}
                >
                  <DragIcon sx={{ fontSize: 14, color: '#666' }} />
                  <Box className="flex-1 min-w-0">
                    <Typography
                      sx={{
                        fontSize: 12,
                        color: '#ccc',
                        fontWeight: 400,
                      }}
                    >
                      {item.name}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: 10,
                        color: '#777',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.description}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Box>
          </Collapse>
        </Box>
      ))}

      {/* Tip */}
      <Box className="px-3 mt-3">
        <Typography sx={{ fontSize: 10, color: '#666', lineHeight: 1.5 }}>
          拖拽组件到画布上开始设计
        </Typography>
      </Box>
    </Box>
  );
};

export default ComponentPalette;
