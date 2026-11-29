import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SPACING } from '../constants/theme';
import { AppIcon, PaperCard, AppButton } from '../components/ui';

export default function PublishSuccessScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <PaperCard variant="elevated" padding={SPACING.xl} radius={RADII.xl} style={styles.card}>
          <View style={styles.iconCircle}>
            <AppIcon name="checkmark-circle" size={56} color={COLORS.secondary} />
          </View>

          <Text style={styles.title}>Publicação Concluída!</Text>
          <Text style={styles.subtitle}>
            Seu livro já está visível para os leitores da comunidade GiraLivro.
          </Text>

          <View style={styles.actions}>
            <AppButton
              title="Ver Minha Estante Virtual"
              icon="library-outline"
              onPress={() => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'MyVirtualShelf' }],
                });
              }}
            />

            <AppButton
              title="Ir para o Início"
              variant="outline"
              onPress={() => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'HomeLogado' }],
                });
              }}
            />
          </View>
        </PaperCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: SPACING.lg,
  },
  card: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: RADII.xl,
    backgroundColor: COLORS.secondaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 25,
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.subtitle,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
});
