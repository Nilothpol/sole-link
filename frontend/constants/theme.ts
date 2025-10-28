export const theme = {
  colors: {
    primary: '#FF6B9D',
    secondary: '#C44D7B',
    accent: '#FEC5E5',
    background: '#FFF5F9',
    backgroundDark: '#1A1A2E',
    text: '#2D2D2D',
    textLight: '#666',
    white: '#FFFFFF',
    error: '#FF3B30',
    success: '#34C759',
    border: '#FFE5F0',
    gradient1: '#FFE5F0',
    gradient2: '#E5F0FF',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 8,
    md: 16,
    lg: 24,
    full: 9999,
  },
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: '700' as const,
    },
    h2: {
      fontSize: 24,
      fontWeight: '700' as const,
    },
    h3: {
      fontSize: 20,
      fontWeight: '600' as const,
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
    },
    caption: {
      fontSize: 14,
      fontWeight: '400' as const,
    },
  },
};
