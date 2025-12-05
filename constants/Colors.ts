// Kisan AI Guardian - Unified Theme
// Primary green farming theme with dark mode support

const palette = {
  // Primary Greens
  primaryDark: '#004d00',
  primary: '#006400',
  primaryLight: '#4CAF50',
  primaryLighter: '#81C784',
  primaryPale: '#E8F5E9',
  
  // Accent Colors
  accentBlue: '#0066cc',
  accentOrange: '#ff8c00',
  accentPurple: '#9c27b0',
  accentGold: '#FFD700',
  
  // Status Colors
  success: '#28a745',
  warning: '#ffc107',
  danger: '#dc3545',
  info: '#17a2b8',
  
  // Neutrals
  white: '#ffffff',
  background: '#f5f5f5',
  backgroundDark: '#121212',
  card: '#ffffff',
  cardDark: '#1e1e1e',
  border: '#e0e0e0',
  borderDark: '#333333',
  
  // Text
  textPrimary: '#333333',
  textSecondary: '#666666',
  textMuted: '#999999',
  textDark: '#ffffff',
  textSecondaryDark: '#b0b0b0',
};

export const theme = {
  light: {
    primary: palette.primary,
    primaryDark: palette.primaryDark,
    primaryLight: palette.primaryLight,
    background: palette.background,
    card: palette.card,
    text: palette.textPrimary,
    textSecondary: palette.textSecondary,
    textMuted: palette.textMuted,
    border: palette.border,
    tint: palette.primary,
    tabIconDefault: palette.textMuted,
    tabIconSelected: palette.primary,
    tabBarBackground: palette.white,
    headerBackground: palette.primary,
    headerText: palette.white,
  },
  dark: {
    primary: palette.primaryLight,
    primaryDark: palette.primary,
    primaryLight: palette.primaryLighter,
    background: palette.backgroundDark,
    card: palette.cardDark,
    text: palette.textDark,
    textSecondary: palette.textSecondaryDark,
    textMuted: palette.textMuted,
    border: palette.borderDark,
    tint: palette.primaryLight,
    tabIconDefault: palette.textMuted,
    tabIconSelected: palette.primaryLight,
    tabBarBackground: palette.cardDark,
    headerBackground: palette.cardDark,
    headerText: palette.textDark,
  },
  palette,
};

// Export as AppTheme for convenience
export const AppTheme = theme;

// Legacy export for backwards compatibility
export default {
  light: {
    text: palette.textPrimary,
    background: palette.background,
    tint: palette.primary,
    tabIconDefault: palette.textMuted,
    tabIconSelected: palette.primary,
  },
  dark: {
    text: palette.textDark,
    background: palette.backgroundDark,
    tint: palette.primaryLight,
    tabIconDefault: palette.textMuted,
    tabIconSelected: palette.primaryLight,
  },
};
