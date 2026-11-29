import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, RADII, SHADOWS } from '../../constants/theme';
import AppIcon from './AppIcon';

export default function BrandLogo({ size = 'md', style }) {
  const isLg = size === 'lg';
  const boxSize = isLg ? 44 : 34;
  const iconSize = isLg ? 22 : 18;
  const fontSize = isLg ? 26 : 20;

  return (
    <View style={[styles.row, style]}>
      <View
        style={[
          styles.mark,
          { width: boxSize, height: boxSize, borderRadius: isLg ? 14 : 11 },
        ]}
      >
        <AppIcon name="book" size={iconSize} color={COLORS.primary} />
        <View style={styles.leafDot}>
          <AppIcon name="sync" size={isLg ? 11 : 9} color={COLORS.white} />
        </View>
      </View>
      <Text style={[styles.wordmark, { fontSize }]}>
        <Text style={styles.gira}>Gira</Text>
        <Text style={styles.livro}>Livro</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mark: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: '#C6DCFA',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.paper,
  },
  leafDot: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 18,
    height: 18,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.secondary,
    borderWidth: 2,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: FONTS.display,
    letterSpacing: -0.4,
  },
  gira: {
    color: COLORS.primary,
  },
  livro: {
    color: COLORS.secondary,
  },
});
