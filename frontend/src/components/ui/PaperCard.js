import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';

/**
 * PaperCard — Camada de papel tátil (Paper Cut + Bento Grid + Soft UI)
 * variants: 'default' | 'elevated' | 'muted' | 'tintBlue' | 'tintGreen' | 'tintAmber'
 */
export default function PaperCard({
  children,
  variant = 'default',
  padding = SPACING.md,
  radius = RADII.lg,
  style,
}) {
  const variantStyle = VARIANT_STYLES[variant] || VARIANT_STYLES.default;
  return (
    <View
      style={[
        styles.base,
        variantStyle,
        { padding, borderRadius: radius },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
  },
});

const VARIANT_STYLES = {
  default: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  elevated: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    ...SHADOWS.paperLift,
  },
  muted: {
    backgroundColor: COLORS.surfaceMuted,
    borderColor: COLORS.border,
  },
  tintBlue: {
    backgroundColor: COLORS.surfaceTintBlue,
    borderColor: '#D6E4FA',
    ...SHADOWS.paper,
  },
  tintGreen: {
    backgroundColor: COLORS.surfaceTintGreen,
    borderColor: '#CBE7D3',
    ...SHADOWS.paper,
  },
  tintAmber: {
    backgroundColor: COLORS.surfaceTintAmber,
    borderColor: '#F5DFAA',
    ...SHADOWS.paper,
  },
};
