import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, Chip, StatusBadge, AppButton } from '../components/ui';

const MOCK_BOOKS = [
  {
    id: '1',
    title: '1984',
    author: 'George Orwell',
    year: '1949',
    category: 'Ficção',
    cover: 'https://covers.openlibrary.org/b/id/153253-M.jpg',
    status: 'TROCA',
  },
  {
    id: '2',
    title: 'Dom Casmurro',
    author: 'Machado de Assis',
    year: '1899',
    category: 'Romance',
    cover: 'https://covers.openlibrary.org/b/id/10454955-M.jpg',
    status: 'TROCA',
  },
  {
    id: '3',
    title: 'O Hobbit',
    author: 'J.R.R. Tolkien',
    year: '1937',
    category: 'Fantasia',
    cover: 'https://covers.openlibrary.org/b/id/8406786-M.jpg',
    status: 'VENDA',
  },
];

const CATEGORIES = ['Todos', 'Ficção', 'Romance', 'Fantasia'];

export default function VisitorShowcaseScreen({ route, navigation }) {
  const { selectedObjectives = [] } = route.params || {};

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedBooks, setSelectedBooks] = useState([]);

  const toggleBook = (id) => {
    if (selectedBooks.includes(id)) {
      setSelectedBooks(selectedBooks.filter((bookId) => bookId !== id));
    } else {
      setSelectedBooks([...selectedBooks, id]);
    }
  };

  const visibleBooks = MOCK_BOOKS.filter((book) => {
    const matchesCat =
      selectedCategory === 'Todos' || book.category === selectedCategory;
    const term = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !term ||
      book.title.toLowerCase().includes(term) ||
      book.author.toLowerCase().includes(term);
    return matchesCat && matchesSearch;
  });

  const isButtonEnabled = selectedBooks.length > 0;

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
          <View style={styles.progressInactive} />
          <View style={styles.progressActive} />
          <View style={styles.progressInactive} />
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>O que você quer ler agora?</Text>
        <Text style={styles.subtitle}>
          Selecione alguns livros de interesse para afinarmos sua vitrine inicial.
        </Text>

        <View style={styles.searchContainer}>
          <AppIcon name="search-outline" size={18} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar título ou autor..."
            placeholderTextColor={COLORS.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScrollContent}
          style={{ marginBottom: 18 }}
        >
          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={category}
              selected={selectedCategory === category}
              onPress={() => setSelectedCategory(category)}
            />
          ))}
        </ScrollView>

        <View style={styles.listContainer}>
          {visibleBooks.map((book) => {
            const isSelected = selectedBooks.includes(book.id);
            return (
              <Pressable
                key={book.id}
                style={({ pressed }) => [
                  styles.bookCard,
                  isSelected && styles.bookCardSelected,
                  pressed && { opacity: 0.88 },
                ]}
                onPress={() => toggleBook(book.id)}
              >
                <Image source={{ uri: book.cover }} style={styles.bookCover} resizeMode="cover" />

                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle}>{book.title}</Text>
                  <Text style={styles.bookAuthor}>
                    {book.author} • {book.year}
                  </Text>
                  <StatusBadge modality={book.status} />
                </View>

                <View style={[styles.actionBtn, isSelected && styles.actionBtnSelected]}>
                  <AppIcon
                    name={isSelected ? 'checkmark' : 'add'}
                    size={20}
                    color={COLORS.white}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.selectionInfo}>
          <Text style={styles.selectionText}>Interesses selecionados</Text>
          <View style={[styles.counterBadge, isButtonEnabled && styles.counterBadgeActive]}>
            <Text style={[styles.counterText, isButtonEnabled && styles.counterTextActive]}>
              {selectedBooks.length}
            </Text>
          </View>
        </View>

        <AppButton
          title="Continuar"
          iconRight="arrow-forward"
          onPress={() =>
            navigation.navigate('LocationInterest', {
              selectedObjectives,
              selectedBooks,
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
  content: { flex: 1, paddingTop: 8 },
  title: {
    fontFamily: FONTS.display,
    fontSize: 24,
    color: COLORS.text,
    paddingHorizontal: SPACING.md,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    lineHeight: 20,
    paddingHorizontal: SPACING.md,
    marginBottom: 18,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    marginHorizontal: SPACING.md,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 14,
    ...SHADOWS.paper,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.text,
  },
  chipsScrollContent: {
    paddingHorizontal: SPACING.md,
    gap: 8,
  },
  listContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 24,
    gap: 10,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  bookCardSelected: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.surfaceTintGreen,
  },
  bookCover: {
    width: 60,
    height: 84,
    borderRadius: RADII.xs,
    backgroundColor: COLORS.surfaceMuted,
  },
  bookInfo: { flex: 1, marginLeft: 12 },
  bookTitle: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text, marginBottom: 2 },
  bookAuthor: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, marginBottom: 8 },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  actionBtnSelected: {
    backgroundColor: COLORS.secondary,
  },
  footer: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 12,
  },
  selectionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectionText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.subtitle },
  counterBadge: {
    backgroundColor: COLORS.surfaceMuted,
    minWidth: 26,
    height: 26,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  counterBadgeActive: { backgroundColor: COLORS.primary },
  counterText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.subtitle, fontVariant: ['tabular-nums'] },
  counterTextActive: { color: COLORS.white },
});
