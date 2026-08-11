/**
 * SnapDex — Design System
 * Tokens aligned with Stitch HTML mockups in assets/design_mockups/
 * Normalize layout sizes; never copy mismatched mockup pixels blindly.
 */

export const colors = {
  // Brand (from Stitch tokens)
  primary: '#AE2F34',
  primaryContainer: '#FF6B6B', // Coral CTA fill
  primaryFixed: '#FFDAD8',
  primaryFixedDim: '#FFB3B0',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#6D0010',

  secondary: '#006A65',
  secondaryContainer: '#79F3EA',
  secondaryFixed: '#7CF6EC',
  secondaryFixedDim: '#5DD9D0',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#006F69',

  tertiary: '#6D5E00',
  tertiaryContainer: '#C1AB38',
  tertiaryFixed: '#FBE36A',
  tertiaryFixedDim: '#DEC651',
  onTertiary: '#FFFFFF',
  onTertiaryFixed: '#211B00',
  onTertiaryFixedVariant: '#524600',

  // Surfaces
  background: '#F8F9FA',
  surface: '#F8F9FA',
  surfaceLow: '#F3F4F5',
  surfaceContainer: '#EDEEEF',
  surfaceHigh: '#E7E8E9',
  surfaceVariant: '#E1E3E4',
  surfaceLowest: '#FFFFFF',
  lavenderWash: '#F3E8FF',

  // Text
  text: '#191C1D',
  textSecondary: '#584140',
  textMuted: '#8C706F',
  outline: '#8C706F',
  outlineVariant: '#E0BFBD',

  // Glass
  glass: 'rgba(255, 255, 255, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.5)',
  overlay: 'rgba(15, 23, 42, 0.35)',

  // Rarity (collection filter chips)
  rarity: {
    common: '#4CAF50',
    commonBg: '#E8F5E9',
    commonText: '#2E7D32',
    commonBorder: '#A5D6A7',
    rare: '#2196F3',
    rareBg: '#E3F2FD',
    rareText: '#1565C0',
    rareBorder: '#90CAF9',
    epic: '#9C27B0',
    epicBg: '#F3E5F5',
    epicText: '#6A1B9A',
    epicBorder: '#CE93D8',
    legendary: '#FFB300',
    legendaryBg: '#FFF8E1',
    legendaryText: '#F57F17',
    legendaryBorder: '#FFE082',
    iconic: '#E91E63',
    iconicBg: '#FCE4EC',
    iconicText: '#880E4F',
    iconicBorder: '#F48FB1',
  },

  success: '#22C55E',
  warning: '#F59E0B',
  error: '#BA1A1A',

  gradients: {
    coral: ['#FF6B6B', '#AE2F34'] as const,
    turquoise: ['#79F3EA', '#006A65'] as const,
    sun: ['#FBE36A', '#DEC651'] as const,
    holo: ['#FF6B6B', '#FBE36A', '#7CF6EC', '#FFB3B0', '#79F3EA'] as const,
    softSky: ['#F8F9FA', '#F3E8FF'] as const,
    softLavender: ['#F3E8FF', '#FFFFFF'] as const,
    upgradeCta: ['#FF6B6B', '#FBE36A'] as const,
    progress: ['#FF6B6B', '#79F3EA'] as const,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  screen: 16, // margin-mobile
} as const;

export const borderRadius = {
  sm: 8,
  md: 16, // DEFAULT 1rem
  lg: 24, // ~1.5rem normalized
  xl: 32, // ~2rem
  xxl: 48,
  full: 999,
} as const;

export const typography = {
  size: {
    xs: 12, // label-sm
    sm: 14, // label-md
    md: 16, // body-md
    lg: 18, // body-lg / card title
    xl: 24, // headline-md
    xxl: 28, // headline-lg-mobile
    hero: 34,
  },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
} as const;

export const shadows = {
  sm: {
    shadowColor: '#AE2F34',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#AE2F34',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#006A65',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  button: {
    shadowColor: '#FF6B6B',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 10,
  }),
} as const;

/** Unified CTA — pill coral from mockups */
export const buttonMetrics = {
  height: 56,
  paddingHorizontal: spacing.xl,
  borderRadius: borderRadius.full,
  fontSize: typography.size.sm,
  fontWeight: typography.weight.semibold,
  letterSpacing: 0.7,
} as const;

export const cardMetrics = {
  aspectRatio: 3 / 4,
  borderWidth: 3,
  borderRadius: borderRadius.md,
  gridGap: spacing.sm,
} as const;

export const animation = {
  pressScale: 0.95,
  spring: {
    damping: 14,
    stiffness: 220,
    mass: 0.7,
  },
  glowDuration: 1800,
} as const;

export const theme = {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  buttonMetrics,
  cardMetrics,
  animation,
} as const;

export type Theme = typeof theme;
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'iconic';

export {CARD_RARITY, getCardRarity} from './cardRarity';
export type {CardRarityVisual} from './cardRarity';

export default theme;
