import { MD3LightTheme as DefaultTheme } from 'react-native-paper';

export const COLORS = {
  primary: '#248B45',         // Forest green - FoodSaver Brand
  primaryLight: '#E8F5E9',    // Soft pastel green for badges/chips
  primaryDark: '#1B6B34',     // Deep green for headers and active states
  secondary: '#FF9800',       // Warm Amber/Orange for alerts & food categories
  secondaryLight: '#FFF3E0',  // Light amber background
  accent: '#2E7D32',          // Fresh foliage accent
  background: '#F6FBF5',      // Clean off-white mint background
  surface: '#FFFFFF',         // Card white
  text: '#1C271E',            // High contrast charcoal green-tinted text
  textSecondary: '#617865',   // Subdued slate-green text
  border: '#E0EBE1',          // Subtle sage border
  danger: '#E53935',          // Red for non-veg / rejections / critical alerts
  dangerLight: '#FFEBEE',     // Soft red background
  success: '#2E7D32',         // Green for veg / accepted / verified
  successLight: '#E8F5E9',    // Soft success background
  warning: '#F57C00',         // Attention required / pickup expiring soon
  warningLight: '#FFF8E1',    // Soft warning background
  info: '#1976D2',            // Info blue
  cardShadow: 'rgba(36, 139, 69, 0.08)',
};

export const FONTS = {
  regular: {
    fontFamily: 'System',
    fontWeight: '400',
  },
  medium: {
    fontFamily: 'System',
    fontWeight: '600',
  },
  bold: {
    fontFamily: 'System',
    fontWeight: '700',
  },
  heavy: {
    fontFamily: 'System',
    fontWeight: '800',
  },
};

export const SIZES = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  radiusSm: 8,
  radiusMd: 16,
  radiusLg: 24,
  radiusFull: 999,
};

export const paperTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: COLORS.primaryLight,
    onPrimaryContainer: COLORS.primaryDark,
    background: COLORS.background,
    surface: COLORS.surface,
    onSurface: COLORS.text,
    outline: COLORS.border,
  },
  roundness: SIZES.radiusMd,
};
