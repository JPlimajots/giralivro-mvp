import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { Chip, AppButton } from '../components/ui';

const GENRES = [
  'Todos',
  'Ficção',
  'Romance',
  'Fantasia',
  'Ciência',
  'História',
  'Biografia',
  'Acadêmico',
  'Infantil',
  'Outros',
];

const MODALITIES = ['Todas', 'TROCA', 'VENDA', 'DOAÇÃO'];

const DISTANCES = [
  { label: 'Qualquer distância', value: 999 },
  { label: 'Até 5 km', value: 5 },
  { label: 'Até 10 km', value: 10 },
  { label: 'Até 25 km', value: 25 },
  { label: 'Até 50 km', value: 50 },
];

export default function FilterBottomSheet({
  visible = false,
  onClose,
  filters,
  currentFilters,
  onApply,
  onApplyFilters,
}) {
  const insets = useSafeAreaInsets();
  const activeFilters = currentFilters || filters || {};

  const [selectedGenre, setSelectedGenre] = useState(activeFilters.genre || 'Todos');
  const [selectedModality, setSelectedModality] = useState(activeFilters.modality || 'Todas');
  const [selectedDistance, setSelectedDistance] = useState(activeFilters.maxDistance || 999);

  useEffect(() => {
    if (activeFilters) {
      setSelectedGenre(activeFilters.genre || 'Todos');
      setSelectedModality(activeFilters.modality || 'Todas');
      setSelectedDistance(activeFilters.maxDistance || 999);
    }
  }, [visible, activeFilters.genre, activeFilters.modality, activeFilters.maxDistance]);

  const dispatchApply = (payload) => {
    if (typeof onApply === 'function') onApply(payload);
    if (typeof onApplyFilters === 'function') onApplyFilters(payload);
    if (typeof onClose === 'function') onClose();
  };

  const handleApply = () => {
    dispatchApply({
      genre: selectedGenre === 'Todos' ? null : selectedGenre,
      modality: selectedModality === 'Todas' ? null : selectedModality,
      maxDistance: selectedDistance === 999 ? null : selectedDistance,
    });
  };

  const handleReset = () => {
    setSelectedGenre('Todos');
    setSelectedModality('Todas');
    setSelectedDistance(999);
    dispatchApply({ genre: null, modality: null, maxDistance: null });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={[styles.sheetContent, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.dragHandle} />

          <View style={styles.header}>
            <Text style={styles.title}>Filtrar busca</Text>
            <Pressable onPress={handleReset} hitSlop={10}>
              <Text style={styles.resetText}>Limpar</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Modalidade de aquisição</Text>
            <View style={styles.chipsContainer}>
              {MODALITIES.map((modality) => (
                <Chip
                  key={modality}
                  label={modality === 'Todas' ? 'Todas' : modality.charAt(0) + modality.slice(1).toLowerCase()}
                  selected={selectedModality === modality}
                  onPress={() => setSelectedModality(modality)}
                />
              ))}
            </View>

            <Text style={styles.sectionTitle}>Distância máxima (GPS)</Text>
            <View style={styles.chipsContainer}>
              {DISTANCES.map((d) => (
                <Chip
                  key={d.label}
                  label={d.label}
                  selected={selectedDistance === d.value}
                  onPress={() => setSelectedDistance(d.value)}
                />
              ))}
            </View>

            <Text style={styles.sectionTitle}>Gênero literário</Text>
            <View style={styles.chipsContainer}>
              {GENRES.map((g) => (
                <Chip
                  key={g}
                  label={g}
                  selected={selectedGenre === g}
                  onPress={() => setSelectedGenre(g)}
                />
              ))}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <AppButton title="Aplicar filtros" onPress={handleApply} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheetContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingTop: 12,
    maxHeight: '84%',
    borderTopWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.floatingBar,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.text,
  },
  resetText: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    color: COLORS.primary,
  },
  body: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  sectionTitle: {
    fontFamily: FONTS.title,
    fontSize: 15,
    color: COLORS.text,
    marginTop: 10,
    marginBottom: 10,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
});
