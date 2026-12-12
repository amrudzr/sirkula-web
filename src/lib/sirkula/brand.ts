export const brandTokens = {
  colors: {
    // 5-Color Cool Gradient (Official Sirkula Palette)
    mint: '#72D98D',
    seafoam: '#50B799',
    teal: '#2E959F',
    ocean: '#0472A2',
    cobalt: '#004DA1',
    navy: '#063B5B',
    // Semantic aliases
    primary: '#0472A2',
    primaryHover: '#004DA1',
    accent: '#2E959F',
    highlight: '#72D98D',
    lightSoft: '#E6F5F8',
    lightMintSoft: '#EAF9EF',
    background: '#F4F9FB',
    surface: '#FFFFFF',
    textPrimary: '#082F49',
    textSecondary: '#4B6475',
    warning: '#D97706',
    error: '#DC2626',
    success: '#2E959F',
  },
  gradients: {
    coolFull: 'linear-gradient(135deg, #72D98D 0%, #50B799 25%, #2E959F 50%, #0472A2 75%, #004DA1 100%)',
    coolDeep: 'linear-gradient(135deg, #2E959F 0%, #0472A2 50%, #004DA1 100%)',
  },
  typography: {
    fontFamily: 'Geist, Inter, system-ui, -apple-system, sans-serif',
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
