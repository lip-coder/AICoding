/**
 * 赛博朋克全局样式注入
 * 3D效果、霓虹光效、CRT扫描线、粒子背景
 */
export const cyberpunkTheme = {
  colors: {
    bg: '#0a0a0f',
    surface: '#12121a',
    surface2: '#1a1a2e',
    border: '#2a2a4a',
    primary: '#ff00ff',      // 霓虹粉
    secondary: '#00fff0',    // 霓虹青
    accent: '#7000ff',       // 霓虹紫
    warning: '#ffaa00',
    text: '#e0e0ff',
    textDim: '#6a6a8a',
    success: '#00ff88',
    error: '#ff3355',
  },
  shadows: {
    glow: (color: string) => `0 0 7px ${color}, 0 0 20px ${color}40, 0 0 40px ${color}20`,
    inner: 'inset 0 0 30px rgba(0,0,0,0.5)',
  },
  fonts: {
    mono: '"SF Mono","SFMono-Regular","Cascadia Code",Consolas,monospace',
    display: '"SF Pro Display",-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
    body: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
  },
};

export const cyberpunkCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap');

  :root {
    --cp-bg: ${cyberpunkTheme.colors.bg};
    --cp-surface: ${cyberpunkTheme.colors.surface};
    --cp-surface2: ${cyberpunkTheme.colors.surface2};
    --cp-border: ${cyberpunkTheme.colors.border};
    --cp-primary: ${cyberpunkTheme.colors.primary};
    --cp-secondary: ${cyberpunkTheme.colors.secondary};
    --cp-accent: ${cyberpunkTheme.colors.accent};
    --cp-text: ${cyberpunkTheme.colors.text};
    --cp-text-dim: ${cyberpunkTheme.colors.textDim};
  }

  /* 全局背景 + 网格 */
  body {
    background: var(--cp-bg) !important;
    background-image:
      linear-gradient(rgba(255,0,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,255,240,0.03) 1px, transparent 1px) !important;
    background-size: 40px 40px !important;
    color: var(--cp-text) !important;
  }

  /* CRT 扫描线 */
  body::after {
    content: '';
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(0,0,0,0.03) 2px,
      rgba(0,0,0,0.03) 4px
    );
    pointer-events: none;
    z-index: 9999;
  }

  /* 全局滚动条 */
  ::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  ::-webkit-scrollbar-track {
    background: var(--cp-bg);
  }
  ::-webkit-scrollbar-thumb {
    background: var(--cp-border);
    border-radius: 3px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: var(--cp-primary);
    box-shadow: 0 0 10px var(--cp-primary);
  }

  /* 霓虹发光文本 */
  .neon-text-pink {
    color: var(--cp-primary);
    text-shadow: 0 0 7px var(--cp-primary), 0 0 20px var(--cp-primary);
  }
  .neon-text-cyan {
    color: var(--cp-secondary);
    text-shadow: 0 0 7px var(--cp-secondary), 0 0 20px var(--cp-secondary);
  }
  .neon-text-purple {
    color: var(--cp-accent);
    text-shadow: 0 0 7px var(--cp-accent), 0 0 20px var(--cp-accent);
  }

  /* glitch 动画 */
  @keyframes glitch {
    0%, 90%, 100% { transform: translate(0); }
    92% { transform: translate(-3px, 1px); }
    94% { transform: translate(3px, -1px); }
    96% { transform: translate(-2px, -1px); }
    98% { transform: translate(2px, 1px); }
  }
  .glitch {
    animation: glitch 3s infinite;
  }

  /* 呼吸光晕 */
  @keyframes breathe {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }
  .breathe-glow {
    animation: breathe 2s ease-in-out infinite;
  }

  /* 3D 透视 hover */
  .tilt-3d {
    transition: transform 0.3s ease;
    transform-style: preserve-3d;
    perspective: 1000px;
  }
  .tilt-3d:hover {
    transform: perspective(1000px) rotateX(-2deg) rotateY(2deg) scale(1.02);
  }

  /* 霓虹边框 */
  .neon-border {
    border: 1px solid var(--cp-border);
    box-shadow: 0 0 10px rgba(255,0,255,0.1), inset 0 0 10px rgba(0,255,240,0.05);
  }

  /* 毛玻璃面板 */
  .glass-panel {
    background: rgba(18, 18, 26, 0.85);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 0, 255, 0.15);
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
  }

  /* 霓虹按钮 */
  .neon-btn {
    background: linear-gradient(135deg, var(--cp-primary), var(--cp-accent)) !important;
    color: #fff !important;
    text-shadow: 0 0 10px rgba(255,255,255,0.5) !important;
    box-shadow: 0 0 15px var(--cp-primary), 0 0 30px var(--cp-primary) !important;
    transition: all 0.3s ease !important;
  }
  .neon-btn:hover {
    box-shadow: 0 0 25px var(--cp-primary), 0 0 50px var(--cp-primary) !important;
    transform: scale(1.05);
  }
`;
