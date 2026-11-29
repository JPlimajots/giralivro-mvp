import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, PaperCard, AppButton, BrandLogo, StatusBadge } from '../components/ui';

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topSection}>
        <BrandLogo size="lg" />
      </View>

      <View style={styles.heroSection}>
        {/* Bento Paper Cut visual card */}
        <PaperCard variant="elevated" padding={SPACING.lg} radius={RADII.xl} style={styles.heroCard}>
          <View style={styles.emblemStack}>
            <View style={styles.emblemOuter}>
              <View style={styles.emblemInner}>
                <AppIcon name="book-outline" size={44} color={COLORS.primary} />
              </View>
              <View style={styles.emblemLeaf}>
                <AppIcon name="leaf" size={16} color={COLORS.white} />
              </View>
            </View>
          </View>

          <View style={styles.modalityRow}>
            <StatusBadge label="Troca" tone="secondary" icon="repeat-outline" />
            <StatusBadge label="Venda" tone="accent" icon="pricetag-outline" />
            <StatusBadge label="Doação" tone="donation" icon="gift-outline" />
          </View>
        </PaperCard>

        <Text style={styles.headline}>
          Renove sua estante e faça novas histórias circularem.
        </Text>

        <PaperCard variant="tintBlue" padding={SPACING.md} style={styles.infoCard}>
          <View style={styles.infoIconBox}>
            <AppIcon name="people-outline" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.infoText}>
            Conectamos leitores e famílias da sua região para trocar, vender com preço justo ou doar livros parados.
          </Text>
        </PaperCard>
      </View>

      <View style={styles.footerContainer}>
        <AppButton
          title="Começar configuração rápida"
          iconRight="arrow-forward"
          onPress={() => navigation.navigate('ObjectiveScreen')}
        />

        <View style={styles.loginLinkRow}>
          <Text style={styles.loginText}>Já tem uma conta? </Text>
          <Pressable
            onPress={() => navigation.navigate('Login')}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.loginLink}>Fazer Login</Text>
          </Pressable>
        </View>

        <Text style={styles.footerCaption}>
          Economia circular para leitura e educação.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  topSection: {
    alignItems: 'center',
  },
  heroSection: {
    gap: SPACING.md,
  },
  heroCard: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  emblemStack: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  emblemOuter: {
    width: 126,
    height: 126,
    borderRadius: 36,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  emblemInner: {
    width: 86,
    height: 86,
    borderRadius: 26,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#C6DCFA',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.paper,
  },
  emblemLeaf: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    borderWidth: 3,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  headline: {
    fontFamily: FONTS.display,
    fontSize: 25,
    lineHeight: 31,
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 19,
  },
  footerContainer: {
    gap: 14,
  },
  loginLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
  },
  loginLink: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    color: COLORS.primary,
  },
  footerCaption: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
