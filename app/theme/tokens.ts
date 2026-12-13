import { Platform } from 'react-native';

/**
 * Rhema design tokens — "sermon first" redesign.
 * Warm ink black, ivory type, coral as the single action colour,
 * gold reserved for scripture.
 */
export const colors = {
  bg: '#0B0A09',
  surface: '#161412',
  surfaceRaised: '#1F1C19',
  line: '#2A2622',
  lineSoft: '#1F1C19',

  text: '#F4EFE8',
  textSoft: '#D9D2C8',
  muted: '#A39B91',
  faint: '#8A8279',
  disabled: '#3A3530',
  waveMid: '#5A524A',
  fadedText: '#857D74',
  ghostText: '#4A443E',

  accent: '#E8503A',
  accentGlowInner: '#2A1914',
  accentGlowOuter: '#1B1310',
  onAccent: '#0B0A09',

  scripture: '#E9C46A',
  scriptureSoft: '#C9B68A',
  scriptureBg: '#2B2416',
  scriptureTrack: '#4A3F28',

  paper: '#F4EFE8',
  onPaper: '#0B0A09',
  onPaperMuted: '#5C554E',
  paperChip: '#E8E0D3',

  danger: '#E8503A',
} as const;

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: '"Instrument Serif", Georgia, "Times New Roman", serif',
  }) as string,
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }) as string,
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 999,
} as const;

export const space = {
  screenX: 20,
  screenTop: 24,
} as const;

/** Small uppercase label used above sections. */
export const eyebrow = {
  fontSize: 12,
  fontWeight: '500' as const,
  color: colors.faint,
  letterSpacing: 0.8,
};
