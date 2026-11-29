import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, AppButton } from '../components/ui';

const OPTIONS = [
  {
    id: 'comprar',
    title: 'Comprar',
    subtitle: 'Encontrar livros em bom estado por um preço justo',
    icon: 'bag-handle-outline',
  },
  {
    id: 'vender',
    title: 'Vender',
    subtitle: 'Passar livros antigos adiante e recuperar valor',
    icon: 'pricetag-outline',
  },
  {
    id: 'trocar',
    title: 'Trocar',
    subtitle: 'Circular exemplares e receber outras histórias',
    icon: 'repeat-outline',
  },
  {
    id: 'doar',
    title: 'Doar',
    subtitle: 'Compartilhar livros gratuitamente com outros leitores',
    icon: 'gift-outline',
  },
];

export default function ObjectiveScreen({ navigation }) {
  const [selectedOptions, setSelectedOptions] = useState([]);

  const isAllSelected = selectedOptions.length === OPTIONS.length;
  const isButtonEnabled = selectedOptions.length > 0;

  const handleToggle = (id) => {
    if (id === 'todas') {
      setSelectedOptions(isAllSelected ? [] : OPTIONS.map((opt) => opt.id));
    } else if (selectedOptions.includes(id)) {
      setSelectedOptions(selectedOptions.filter((item) => item !== id));
    } else {
      setSelectedOptions([...selectedOptions, id]);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.8 }]}
          accessibilityLabel="Voltar"
        >
          <AppIcon name="chevron-back" size={22} color={COLORS.text} />
        </Pressable>

        <View style={styles.progressContainer}>
          <View style={styles.progressActive} />
          <View style={styles.progressInactive} />
          <View style={styles.progressInactive} />
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Qual seu principal objetivo hoje?</Text>
        <Text style={styles.subtitle}>
          Isso nos ajuda a personalizar as recomendações de leitura para a sua estante.
        </Text>

        {OPTIONS.map((option) => {
          const isSelected = selectedOptions.includes(option.id);
          return (
            <Pressable
              key={option.id}
              style={({ pressed }) => [
                styles.card,
                isSelected && styles.cardSelected,
                pressed && { opacity: 0.88 },
              ]}
              onPress={() => handleToggle(option.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected }}
            >
              <View style={[styles.iconBox, isSelected && styles.iconBoxSelected]}>
                <AppIcon
                  name={option.icon}
                  size={20}
                  color={isSelected ? COLORS.white : COLORS.primary}
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={styles.cardTitle}>{option.title}</Text>
                <Text style={styles.cardSubtitle}>{option.subtitle}</Text>
              </View>

              <View style={[styles.checkboxOuter, isSelected && styles.checkboxSelected]}>
                {isSelected ? <AppIcon name="checkmark" size={15} color={COLORS.white} /> : null}
              </View>
            </Pressable>
          );
        })}

        <Pressable
          style={({ pressed }) => [
            styles.card,
            isAllSelected && styles.cardSelected,
            { marginTop: 4 },
            pressed && { opacity: 0.88 },
          ]}
          onPress={() => handleToggle('todas')}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isAllSelected }}
        >
          <View style={[styles.iconBox, isAllSelected && styles.iconBoxSelected]}>
            <AppIcon
              name="infinite-outline"
              size={22}
              color={isAllSelected ? COLORS.white : COLORS.primary}
            />
          </View>

          <View style={styles.textContainer}>
            <Text style={styles.cardTitle}>Todas as opções</Text>
            <Text style={styles.cardSubtitle}>Quero aproveitar tudo no GiraLivro</Text>
          </View>

          <View style={[styles.checkboxOuter, isAllSelected && styles.checkboxSelected]}>
            {isAllSelected ? <AppIcon name="checkmark" size={15} color={COLORS.white} /> : null}
          </View>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        <AppButton
          title="Continuar"
          iconRight="arrow-forward"
          disabled={!isButtonEnabled}
          onPress={() =>
            navigation.navigate('VisitorShowcaseScreen', {
              selectedObjectives: selectedOptions,
            })
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.paper,
  },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressActive: { width: 26, height: 5, backgroundColor: COLORS.primary, borderRadius: 3 },
  progressInactive: { width: 8, height: 5, backgroundColor: COLORS.borderStrong, borderRadius: 3 },
  scrollContent: { paddingHorizontal: SPACING.md, paddingBottom: 32, paddingTop: 8 },
  title: { fontFamily: FONTS.display, fontSize: 24, color: COLORS.text, marginBottom: 8 },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    lineHeight: 21,
    marginBottom: 22,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.lg,
    padding: 14,
    marginBottom: 10,
    ...SHADOWS.paper,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceTintBlue,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconBoxSelected: {
    backgroundColor: COLORS.primary,
  },
  textContainer: { flex: 1, paddingRight: 10 },
  cardTitle: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text },
  cardSubtitle: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, marginTop: 2, lineHeight: 17 },
  checkboxOuter: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
  },
});
