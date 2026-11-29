import { Platform } from 'react-native';

/**
 * Centralized Design System Tokens — GiraLivro v2
 * Style: Paper Cut + Bento Grid + Soft UI
 * Accessible AA/AAA evolution of GiraLivro's official brand identity
 */
export const COLORS = {
  // Brand & Semantic
  primary: '#1652B8',          // Azul Conhecimento (AA/AAA)
  primaryHover: '#1E64D8',
  primaryLight: '#E8F0FC',     // Azul tint suave
  secondary: '#1B7A3D',        // Verde Sustentável (AA/AAA)
  secondaryLight: '#E6F4EA',   // Verde tint suave
  accent: '#9A6300',           // Âmbar acessível para Venda / Gamificação
  accentBright: '#FBC02D',     // Amarelo destaque (ícones/estrelas)
  accentLight: '#FEF3D6',      // Âmbar tint suave
  donation: '#0F766E',         // Teal editorial para Doação
  donationLight: '#E6F6F4',    // Teal tint suave

  // Paper Cut Surfaces
  background: '#F4F3EE',       // Papel quente (canvas principal)
  surface: '#FFFFFF',          // Camada de papel branca (cards/modais)
  surfaceMuted: '#EDEBE4',     // Papel rebaixado (inputs/placeholders)
  surfaceTintBlue: '#EEF4FC',  // Bento tint azul
  surfaceTintGreen: '#EDF7F0', // Bento tint verde (impacto/economia)
  surfaceTintAmber: '#FEF6E4', // Bento tint âmbar

  // Typography
  text: '#16161A',             // Tinta principal
  subtitle: '#5A5D66',         // Texto secundário (AA >= 5.5:1)
  muted: '#848791',            // Placeholders / timestamps
  white: '#FFFFFF',

  // Borders & Dividers
  border: '#E4E2DA',           // Borda sutil de papel
  borderStrong: '#D3D0C5',     // Borda de destaque / foco

  // States
  danger: '#C62828',           // Vermelho exclusão/alerta/desconto
  dangerLight: '#FDECEC',      // Fundo alerta suave
  disabled: '#A6A8B1',         // Estado desabilitado
  scrim: 'rgba(22, 22, 26, 0.45)',
};

export const FONTS = {
  display: 'Nunito_800ExtraBold',
  title: 'Nunito_700Bold',
  titleSemi: 'Nunito_600SemiBold',
  bold: 'Inter_700Bold',
  semibold: 'Inter_600SemiBold',
  medium: 'Inter_500Medium',
  regular: 'Inter_400Regular',
};

export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const RADII = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const SHADOWS = {
  paper: Platform.select({
    ios: {
      shadowColor: '#1E1D1A',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
    },
    android: {
      elevation: 2,
    },
    web: {
      boxShadow: '0px 3px 12px rgba(30, 29, 26, 0.06)',
    },
  }),
  paperLift: Platform.select({
    ios: {
      shadowColor: '#1E1D1A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.09,
      shadowRadius: 18,
    },
    android: {
      elevation: 5,
    },
    web: {
      boxShadow: '0px 8px 24px rgba(30, 29, 26, 0.09)',
    },
  }),
  floatingBar: Platform.select({
    ios: {
      shadowColor: '#16161A',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
    },
    android: {
      elevation: 8,
    },
    web: {
      boxShadow: '0px 10px 28px rgba(22, 22, 26, 0.12)',
    },
  }),
  primaryGlow: Platform.select({
    ios: {
      shadowColor: '#1652B8',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
    },
    android: {
      elevation: 6,
    },
    web: {
      boxShadow: '0px 6px 16px rgba(22, 82, 184, 0.28)',
    },
  }),
};

export const TYPOGRAPHY = {
  display: {
    fontFamily: FONTS.display,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: COLORS.text,
  },
  h1: {
    fontFamily: FONTS.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
    color: COLORS.text,
  },
  h2: {
    fontFamily: FONTS.title,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
    color: COLORS.text,
  },
  title: {
    fontFamily: FONTS.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.text,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.text,
  },
  caption: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.subtitle,
  },
  label: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.subtitle,
  },
  numeric: {
    fontVariant: ['tabular-nums'],
  },
};

/**
 * Helper para cores semânticas de modalidade (Venda / Troca / Doação)
 */
export function getModalityStyle(transactionType = '') {
  const normalized = String(transactionType || '').toUpperCase();
  if (normalized.includes('DOA')) {
    return {
      label: 'Doação',
      bg: COLORS.donationLight,
      text: COLORS.donation,
      border: '#B8E3DF',
    };
  }
  if (normalized.includes('TROCA') && normalized.includes('VENDA')) {
    return {
      label: 'Troca / Venda',
      bg: COLORS.primaryLight,
      text: COLORS.primary,
      border: '#C6DCFA',
    };
  }
  if (normalized.includes('TROCA')) {
    return {
      label: 'Troca',
      bg: COLORS.secondaryLight,
      text: COLORS.secondary,
      border: '#BEE3C9',
    };
  }
  if (normalized.includes('VENDA')) {
    return {
      label: 'Venda',
      bg: COLORS.accentLight,
      text: COLORS.accent,
      border: '#F7DF9E',
    };
  }
  return {
    label: transactionType || 'Disponível',
    bg: COLORS.surfaceMuted,
    text: COLORS.subtitle,
    border: COLORS.border,
  };
}
