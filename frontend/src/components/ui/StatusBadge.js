import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, RADII, getModalityStyle } from '../../constants/theme';
import AppIcon from './AppIcon';

/**
 * StatusBadge — Badge semântico para Modalidade (Venda/Troca/Doação), Conservação ou Status
 * tone: 'auto' (via modality) | 'primary' | 'secondary' | 'accent' | 'donation' | 'danger' | 'neutral'
 */
export default function StatusBadge({
  label,
  modality,
  tone = 'neutral',
  icon,
  style,
  textStyle,
}) {
  let palette;
  let finalLabel = label;

  if (modality) {
    const m = getModalityStyle(modality);
    palette = { bg: m.bg, text: m.text, border: m.border };
    finalLabel = label || m.label;
  } else {
    palette = TONES[tone] || TONES.neutral;
  }

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      {icon ? <AppIcon name={icon} size={12} color={palette.text} /> : null}
      <Text style={[styles.text, { color: palette.text }, textStyle]} numberOfLines={1}>
        {finalLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  text: {
    fontFamily: FONTS.semibold,
    fontSize: 11,
    letterSpacing: 0.1,
  },
});

const TONES = {
  primary: { bg: COLORS.primaryLight, text: COLORS.primary, border: '#C6DCFA' },
  secondary: { bg: COLORS.secondaryLight, text: COLORS.secondary, border: '#BEE3C9' },
  accent: { bg: COLORS.accentLight, text: COLORS.accent, border: '#F7DF9E' },
  donation: { bg: COLORS.donationLight, text: COLORS.donation, border: '#B8E3DF' },
  danger: { bg: COLORS.dangerLight, text: COLORS.danger, border: '#F5C2C2' },
  neutral: { bg: COLORS.surfaceMuted, text: COLORS.subtitle, border: COLORS.border },
};
