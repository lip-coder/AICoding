import React from 'react';
import { Box, Typography } from '@mui/material';

interface DesignAttribute {
  name: string;
  type: string;
  isPrimary?: boolean;
}

interface DesignNode {
  id: string;
  type: 'entity' | 'class' | 'interface' | 'lifeline' | 'swimlane';
  name: string;
  x: number;
  y: number;
  attributes: DesignAttribute[];
}

interface DesignEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'association' | 'inheritance' | 'implementation' | 'message';
  label?: string;
}

interface DesignCanvasProps {
  nodes: DesignNode[];
  edges: DesignEdge[];
  selectedNodeId: string | null;
  onNodeSelect: (nodeId: string | null) => void;
}

const ENTITY_WIDTH = 200;
const ENTITY_HEADER_HEIGHT = 36;
const ENTITY_ATTR_HEIGHT = 24;

const DesignCanvas: React.FC<DesignCanvasProps> = ({
  nodes,
  edges,
  selectedNodeId,
  onNodeSelect,
}) => {
  const canvasWidth = 1000;
  const canvasHeight = 700;

  /** Calculate the edge path between two nodes */
  const getEdgePath = (
    sourceX: number,
    sourceY: number,
    targetX: number,
    targetY: number,
    sourceNode: DesignNode,
    targetNode: DesignNode
  ): string => {
    const sourceHeight =
      ENTITY_HEADER_HEIGHT + sourceNode.attributes.length * ENTITY_ATTR_HEIGHT;
    const targetHeight =
      ENTITY_HEADER_HEIGHT + targetNode.attributes.length * ENTITY_ATTR_HEIGHT;

    // Determine best connection points
    const dx = targetX - sourceX;
    const dy = targetY - sourceY;

    let sx: number, sy: number, tx: number, ty: number;

    if (Math.abs(dx) > Math.abs(dy)) {
      // Horizontal connection
      if (dx > 0) {
        sx = sourceX + ENTITY_WIDTH;
        sy = sourceY + sourceHeight / 2;
        tx = targetX;
        ty = targetY + targetHeight / 2;
      } else {
        sx = sourceX;
        sy = sourceY + sourceHeight / 2;
        tx = targetX + ENTITY_WIDTH;
        ty = targetY + targetHeight / 2;
      }
    } else {
      // Vertical connection
      if (dy > 0) {
        sx = sourceX + ENTITY_WIDTH / 2;
        sy = sourceY + sourceHeight;
        tx = targetX + ENTITY_WIDTH / 2;
        ty = targetY;
      } else {
        sx = sourceX + ENTITY_WIDTH / 2;
        sy = sourceY;
        tx = targetX + ENTITY_WIDTH / 2;
        ty = targetY + targetHeight;
      }
    }

    const midX = (sx + tx) / 2;
    return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
  };

  /** Calculate the center of an edge for label placement */
  const getEdgeLabelPos = (
    sourceX: number,
    sourceY: number,
    targetX: number,
    targetY: number,
    sourceNode: DesignNode,
    targetNode: DesignNode
  ): { x: number; y: number } => {
    const sourceHeight =
      ENTITY_HEADER_HEIGHT + sourceNode.attributes.length * ENTITY_ATTR_HEIGHT;
    const targetHeight =
      ENTITY_HEADER_HEIGHT + targetNode.attributes.length * ENTITY_ATTR_HEIGHT;

    const dx = targetX - sourceX;
    const dy = targetY - sourceY;

    if (Math.abs(dx) > Math.abs(dy)) {
      const midY = (sourceY + sourceHeight / 2 + targetY + targetHeight / 2) / 2;
      return { x: (sourceX + ENTITY_WIDTH + targetX) / 2, y: midY };
    } else {
      const midX = (sourceX + ENTITY_WIDTH / 2 + targetX + ENTITY_WIDTH / 2) / 2;
      return { x: midX, y: (sourceY + sourceHeight + targetY) / 2 };
    }
  };

  return (
    <Box className="w-full h-full overflow-auto relative" sx={{ bgcolor: '#f8f9fa' }}>
      {/* Canvas Title */}
      <Box
        className="flex items-center justify-between px-4 h-9 flex-shrink-0 sticky top-0 z-10"
        sx={{
          bgcolor: 'rgba(248,249,250,0.95)',
          borderBottom: '1px solid #e0e0e0',
          backdropFilter: 'blur(4px)',
        }}
      >
        <Typography sx={{ fontSize: 12, fontWeight: 500, color: '#666' }}>
          ER 图 — 电商平台数据模型
        </Typography>
        <Typography sx={{ fontSize: 11, color: '#999' }}>
          点击节点查看详情
        </Typography>
      </Box>

      {/* SVG Canvas */}
      <svg
        width={canvasWidth}
        height={canvasHeight}
        style={{ display: 'block' }}
      >
        {/* Grid Pattern */}
        <defs>
          <pattern
            id="grid-dots"
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="10" cy="10" r="1" fill="#d4d4d4" />
          </pattern>
          {/* Arrow marker */}
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="7"
            refX="8"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#5c6bc0" />
          </marker>
        </defs>

        {/* Grid */}
        <rect width={canvasWidth} height={canvasHeight} fill="url(#grid-dots)" />

        {/* Edges */}
        {edges.map((edge) => {
          const sourceNode = nodes.find((n) => n.id === edge.sourceId);
          const targetNode = nodes.find((n) => n.id === edge.targetId);
          if (!sourceNode || !targetNode) return null;

          const path = getEdgePath(
            sourceNode.x,
            sourceNode.y,
            targetNode.x,
            targetNode.y,
            sourceNode,
            targetNode
          );

          const labelPos = getEdgeLabelPos(
            sourceNode.x,
            sourceNode.y,
            targetNode.x,
            targetNode.y,
            sourceNode,
            targetNode
          );

          return (
            <g key={edge.id}>
              {/* Edge line */}
              <path
                d={path}
                fill="none"
                stroke="#5c6bc0"
                strokeWidth={1.5}
                markerEnd="url(#arrowhead)"
                opacity={0.8}
              />
              {/* Edge label */}
              {edge.label && (
                <g transform={`translate(${labelPos.x}, ${labelPos.y})`}>
                  <rect
                    x={-40}
                    y={-10}
                    width={80}
                    height={20}
                    rx={4}
                    fill="#fff"
                    stroke="#e0e0e0"
                    strokeWidth={0.5}
                  />
                  <text
                    textAnchor="middle"
                    dy="4"
                    fill="#666"
                    fontSize="11"
                    fontFamily="Roboto, sans-serif"
                  >
                    {edge.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const nodeHeight =
            ENTITY_HEADER_HEIGHT + node.attributes.length * ENTITY_ATTR_HEIGHT;

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => onNodeSelect(isSelected ? null : node.id)}
              style={{ cursor: 'pointer' }}
            >
              {/* Node shadow */}
              <rect
                x={2}
                y={2}
                width={ENTITY_WIDTH}
                height={nodeHeight}
                rx={6}
                fill="rgba(0,0,0,0.08)"
              />

              {/* Node body */}
              <rect
                x={0}
                y={0}
                width={ENTITY_WIDTH}
                height={nodeHeight}
                rx={6}
                fill="#fff"
                stroke={isSelected ? '#0078d4' : '#d0d0d0'}
                strokeWidth={isSelected ? 2 : 1}
              />

              {/* Header */}
              <rect
                x={0}
                y={0}
                width={ENTITY_WIDTH}
                height={ENTITY_HEADER_HEIGHT}
                rx={6}
                fill={isSelected ? '#0078d4' : '#5c6bc0'}
              />
              {/* Flatten bottom corners of header */}
              <rect
                x={0}
                y={ENTITY_HEADER_HEIGHT - 6}
                width={ENTITY_WIDTH}
                height={6}
                fill={isSelected ? '#0078d4' : '#5c6bc0'}
              />

              <text
                x={12}
                y={23}
                fill="#fff"
                fontSize="13"
                fontWeight="600"
                fontFamily="Roboto, sans-serif"
              >
                {node.name}
              </text>

              {/* Attributes */}
              {node.attributes.map((attr, idx) => (
                <g key={attr.name}>
                  {/* Row separator */}
                  <line
                    x1={0}
                    y1={ENTITY_HEADER_HEIGHT + idx * ENTITY_ATTR_HEIGHT}
                    x2={ENTITY_WIDTH}
                    y2={ENTITY_HEADER_HEIGHT + idx * ENTITY_ATTR_HEIGHT}
                    stroke="#f0f0f0"
                    strokeWidth={0.5}
                  />
                  {/* Key indicator */}
                  {attr.isPrimary && (
                    <text
                      x={8}
                      y={ENTITY_HEADER_HEIGHT + idx * ENTITY_ATTR_HEIGHT + 17}
                      fill="#FBC02D"
                      fontSize="11"
                      fontFamily="Roboto, sans-serif"
                    >
                      🔑
                    </text>
                  )}
                  {/* Attribute name */}
                  <text
                    x={attr.isPrimary ? 24 : 12}
                    y={ENTITY_HEADER_HEIGHT + idx * ENTITY_ATTR_HEIGHT + 17}
                    fill={attr.isPrimary ? '#333' : '#555'}
                    fontSize={12}
                    fontWeight={attr.isPrimary ? 600 : 400}
                    fontFamily="Roboto, sans-serif"
                  >
                    {attr.name}
                  </text>
                  {/* Attribute type */}
                  <text
                    x={ENTITY_WIDTH - 12}
                    y={ENTITY_HEADER_HEIGHT + idx * ENTITY_ATTR_HEIGHT + 17}
                    fill="#999"
                    fontSize={11}
                    textAnchor="end"
                    fontFamily="Roboto, sans-serif"
                  >
                    {attr.type}
                  </text>
                </g>
              ))}
            </g>
          );
        })}

        {/* "Add Node" hint area */}
        <g
          transform={`translate(${canvasWidth / 2 - 60}, ${canvasHeight - 50})`}
          style={{ cursor: 'pointer', opacity: 0.5 }}
        >
          <rect
            x={0}
            y={0}
            width={120}
            height={32}
            rx={16}
            fill="none"
            stroke="#bbb"
            strokeWidth={1}
            strokeDasharray="4,4"
          />
          <text
            x={60}
            y={20}
            textAnchor="middle"
            fill="#999"
            fontSize="12"
            fontFamily="Roboto, sans-serif"
          >
            + 添加实体
          </text>
        </g>
      </svg>
    </Box>
  );
};

export default DesignCanvas;
