import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  InputAdornment,
  IconButton,
  Alert,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Code as CodeIcon,
} from '@mui/icons-material';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleLogin = (e: React.FormEvent): void => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('请输入用户名');
      return;
    }
    if (!password.trim()) {
      setError('请输入密码');
      return;
    }

    setLoading(true);
    // Simulate login delay
    setTimeout(() => {
      setLoading(false);
      navigate('/');
    }, 800);
  };

  return (
    <Box
      className="flex items-center justify-center min-h-screen"
      sx={{
        background: 'linear-gradient(135deg, #0d1117 0%, #161b22 40%, #1a2332 100%)',
      }}
    >
      {/* Background decorative elements */}
      <Box
        className="absolute inset-0 overflow-hidden"
        sx={{ pointerEvents: 'none' }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: '10%',
            left: '15%',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0,120,212,0.15) 0%, transparent 70%)',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: '5%',
            right: '10%',
            width: '300px',
            height: '300px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(92,107,192,0.12) 0%, transparent 70%)',
          }}
        />
      </Box>

      <Card
        className="relative z-10"
        sx={{
          width: 420,
          maxWidth: '90vw',
          backgroundColor: 'rgba(255,255,255,0.98)',
          backdropFilter: 'blur(10px)',
          borderRadius: 3,
        }}
        elevation={0}
      >
        <CardContent sx={{ p: 5 }}>
          {/* Logo & Title */}
          <Box className="flex flex-col items-center mb-8">
            <Box
              className="flex items-center justify-center mb-3"
              sx={{
                width: 56,
                height: 56,
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #0078d4 0%, #5c6bc0 100%)',
              }}
            >
              <CodeIcon sx={{ fontSize: 30, color: '#fff' }} />
            </Box>
            <Typography
              variant="h4"
              sx={{ fontWeight: 700, color: '#1a1a2e', letterSpacing: -0.5 }}
            >
              AI<span style={{ color: '#0078d4' }}>coding</span>
            </Typography>
            <Typography
              variant="body2"
              sx={{ mt: 1, color: '#666', fontSize: 14 }}
            >
              AI 驱动的全栈软件开发平台
            </Typography>
          </Box>

          {/* Error message */}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin}>
            <TextField
              fullWidth
              label="用户名"
              variant="outlined"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名"
              autoComplete="username"
              autoFocus
              sx={{ mb: 2.5 }}
              InputProps={{
                sx: { fontSize: 14 },
              }}
            />
            <TextField
              fullWidth
              label="密码"
              type={showPassword ? 'text' : 'password'}
              variant="outlined"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
              sx={{ mb: 3 }}
              InputProps={{
                sx: { fontSize: 14 },
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      size="small"
                    >
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              sx={{
                py: 1.5,
                fontSize: 15,
                fontWeight: 600,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #0078d4 0%, #5c6bc0 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #006cbe 0%, #4a5ab5 100%)',
                },
              }}
            >
              {loading ? '登录中...' : '登 录'}
            </Button>
          </form>

          {/* Footer */}
          <Typography
            variant="caption"
            sx={{ display: 'block', textAlign: 'center', mt: 4, color: '#999' }}
          >
            AIcoding Platform v1.0.0
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LoginPage;
