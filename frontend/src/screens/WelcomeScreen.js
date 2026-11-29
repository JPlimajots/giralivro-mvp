import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SPACING } from '../constants/theme';
import { PaperCard, AppButton, BrandLogo, StatusBadge } from '../components/ui';

const WELCOME_HERO = require('../../assets/welcome-hero.jpg');

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topSection}>
        <BrandLogo size="lg" />
      </View>

      <View style={styles.heroSection}>
        {/* Card Paper Cut com ilustração editorial exclusiva */}
        <PaperCard variant="elevated" padding={12} radius={RADII.xl} style={styles.heroCard}>
          <View style={styles.heroImageWrap}>
            <Image
              source={WELCOME_HERO}
              style={styles.heroImage}
              resizeMode="cover"
              accessibilityLabel="Ilustração em papel recortado de livros circulando entre leitores"
            />
          </View>

          <View style={styles.modalityRow}>
            <StatusBadge label="Troca" tone="secondary" icon="repeat-outline" />
            <StatusBadge label="Venda" tone="accent" icon="pricetag-outline" />
            <StatusBadge label="Doação" tone="donation" icon="gift-outline" />
          </View>
        </PaperCard>

        <View style={styles.copyBlock}>
          <Text style={styles.headline}>
            Renove sua estante e faça novas histórias circularem.
          </Text>
          <Text style={styles.subtitle}>
            Troque, venda com preço justo ou doe livros parados para leitores e famílias da sua região.
          </Text>
        </View>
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
            <Text style={styles.loginLink}>Fazer login</Text>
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
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  topSection: {
    alignItems: 'center',
  },
  heroSection: {
    gap: SPACING.lg,
  },
  heroCard: {
    alignItems: 'center',
    gap: 14,
  },
  heroImageWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: RADII.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  modalityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 2,
  },
  copyBlock: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  headline: {
    fontFamily: FONTS.display,
    fontSize: 25,
    lineHeight: 31,
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.subtitle,
    textAlign: 'center',
    maxWidth: 320,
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
