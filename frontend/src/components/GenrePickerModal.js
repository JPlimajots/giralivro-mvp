import React, { useEffect, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

/**
 * Lista completa de gêneros com seleção múltipla.
 * Recebe os gêneros já escolhidos e devolve a nova seleção em onApply.
 */
export default function GenrePickerModal({ visible, genres, selected, onApply, onClose }) {
  const [draft, setDraft] = useState(selected);

  useEffect(() => {
    if (visible) setDraft(selected);
  }, [visible, selected]);

  const toggle = (genre) =>
    setDraft((cur) => (cur.includes(genre) ? cur.filter((g) => g !== genre) : [...cur, genre]));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Fechar lista de gêneros" style={styles.iconButton}>
            <Feather name="x" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Mais gêneros</Text>
          <TouchableOpacity onPress={() => setDraft([])} accessibilityLabel="Limpar seleção">
            <Text style={styles.clear}>Limpar</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.list}>
          {genres.map((genre) => {
            const isSelected = draft.includes(genre);
            return (
              <TouchableOpacity
                key={genre}
                style={styles.row}
                onPress={() => toggle(genre)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={genre}
              >
                <Text style={[styles.rowText, isSelected && styles.rowTextSelected]}>{genre}</Text>
                <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                  {isSelected ? <Feather name="check" size={16} color="#FFF" /> : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.applyButton} onPress={() => onApply(draft)}>
            <Text style={styles.applyText}>
              {draft.length ? `Aplicar (${draft.length})` : 'Aplicar'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  iconButton: { padding: 4 },
  title: { fontFamily: 'Nunito_700Bold', fontSize: 18, color: '#333333' },
  clear: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#1E88E5' },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F2',
  },
  rowText: { fontFamily: 'Inter_400Regular', fontSize: 15, color: '#333333' },
  rowTextSelected: { fontFamily: 'Inter_600SemiBold', color: '#005BB5' },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: { backgroundColor: '#1E88E5', borderColor: '#1E88E5' },
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: '#EEEEEE' },
  applyButton: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1E88E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#FFFFFF' },
});
