import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, RADII, SHADOWS } from '../../constants/theme';
import AppIcon from './AppIcon';

/**
 * Chip — Pílula única unificada para filtros da Home, Busca, Filtros, Onboarding e Publicação
 */
export default function Chip({
  label,
  selected = false,
  onPress,
  icon,
  disabled = false,
  style,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.base,
        selected ? styles.selected : styles.unselected,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {icon ? (
        <AppIcon
          name={icon}
          size={15}
          color={selected ? COLORS.white : COLORS.subtitle}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          selected ? styles.labelSelected : styles.labelUnselected,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  selected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    ...SHADOWS.paper,
  },
  unselected: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  labelSelected: {
    color: COLORS.white,
  },
  labelUnselected: {
    color: COLORS.text,
  },
});
