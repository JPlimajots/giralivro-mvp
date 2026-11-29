import React from 'react';
import { Pressable, Text, ActivityIndicator, StyleSheet, View } from 'react-native';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import AppIcon from './AppIcon';

/**
 * AppButton — Botão tátil Soft UI com estados claros e alvo de toque >= 48dp
 * variants: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'dangerSoft'
 */
export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const isDisabled = disabled || loading;
  const v = VARIANTS[variant] || VARIANTS.primary;
  const s = SIZES[size] || SIZES.lg;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        s.container,
        v.container,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.loaderColor} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <AppIcon
              name={icon}
              size={s.iconSize}
              color={isDisabled ? COLORS.muted : v.textColor}
            />
          ) : null}
          <Text
            style={[
              styles.text,
              s.text,
              { color: isDisabled ? COLORS.muted : v.textColor },
              textStyle,
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {iconRight ? (
            <AppIcon
              name={iconRight}
              size={s.iconSize}
              color={isDisabled ? COLORS.muted : v.textColor}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  text: {
    fontFamily: FONTS.semibold,
  },
  disabled: {
    backgroundColor: COLORS.surfaceMuted,
    borderColor: COLORS.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});

const SIZES = {
  sm: {
    container: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 8 },
    text: { fontSize: 13 },
    iconSize: 16,
  },
  md: {
    container: { minHeight: 46, paddingHorizontal: 18, paddingVertical: 11 },
    text: { fontSize: 14 },
    iconSize: 18,
  },
  lg: {
    container: { minHeight: 52, paddingHorizontal: 22, paddingVertical: 14 },
    text: { fontSize: 15 },
    iconSize: 19,
  },
};

const VARIANTS = {
  primary: {
    container: {
      backgroundColor: COLORS.primary,
      borderWidth: 1,
      borderColor: COLORS.primary,
      ...SHADOWS.primaryGlow,
    },
    textColor: COLORS.white,
    loaderColor: COLORS.white,
  },
  secondary: {
    container: {
      backgroundColor: COLORS.secondary,
      borderWidth: 1,
      borderColor: COLORS.secondary,
      ...SHADOWS.paper,
    },
    textColor: COLORS.white,
    loaderColor: COLORS.white,
  },
  outline: {
    container: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      ...SHADOWS.paper,
    },
    textColor: COLORS.text,
    loaderColor: COLORS.primary,
  },
  ghost: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 0,
    },
    textColor: COLORS.primary,
    loaderColor: COLORS.primary,
  },
  danger: {
    container: {
      backgroundColor: COLORS.danger,
      borderWidth: 1,
      borderColor: COLORS.danger,
      ...SHADOWS.paper,
    },
    textColor: COLORS.white,
    loaderColor: COLORS.white,
  },
  dangerSoft: {
    container: {
      backgroundColor: COLORS.dangerLight,
      borderWidth: 1,
      borderColor: '#F5C2C2',
    },
    textColor: COLORS.danger,
    loaderColor: COLORS.danger,
  },
};
