import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, RADII, SPACING } from '../../constants/theme';
import AppIcon from './AppIcon';
import PaperCard from './PaperCard';
import AppButton from './AppButton';

export default function EmptyState({
  icon = 'book-outline',
  title,
  description,
  actionLabel,
  onAction,
  style,
}) {
  return (
    <PaperCard variant="default" padding={SPACING.xl} style={[styles.card, style]}>
      <View style={styles.iconCircle}>
        <AppIcon name={icon} size={28} color={COLORS.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.desc}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          size="md"
          style={styles.btn}
        />
      ) : null}
    </PaperCard>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontFamily: FONTS.title,
    fontSize: 17,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  desc: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.subtitle,
    textAlign: 'center',
    maxWidth: 280,
  },
  btn: {
    marginTop: SPACING.md,
    alignSelf: 'stretch',
  },
});
