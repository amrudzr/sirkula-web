export const brandTokens = {
  colors: {
    primaryForest: '#14532D',
    primaryEmerald: '#15803D',
    primaryGreen: '#168653',
    accentGreen: '#22C55E',
    lightGreen: '#E9F7EF',
    lightAccent: '#86EFAC',
    darkGreen: '#105B3D',
    background: '#F7FAF8',
    surface: '#FFFFFF',
    textPrimary: '#17231D',
    textSecondary: '#718078',
    warning: '#E9A23B',
    error: '#DC5555',
    success: '#218C5A',
  },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  radius: {
    card: '1rem',
    button: '0.75rem',
    badge: '9999px',
  },
} as const;

export const sirkulaRoutes = {
  landing: '/',
  user: '/app',
  userLogin: '/login',
  userRegister: '/register',
  admin: '/admin',
  adminDashboard: '/admin/dashboard',
} as const;
