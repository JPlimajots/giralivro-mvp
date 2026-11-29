import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import {
  AppIcon,
  PaperCard,
  AppButton,
  Chip,
  StatusBadge,
  BrandLogo,
  EmptyState,
} from '../components/ui';

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'Ficção', label: 'Ficção' },
  { id: 'Romance', label: 'Romance' },
  { id: 'Fantasia', label: 'Fantasia' },
];

export default function VisitorScreen({ navigation, route }) {
  const {
    selectedObjectives = [],
    selectedGenres = [],
    cep = '',
    addressInfo = null,
  } = route.params || {};

  const [searchText, setSearchText] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('todos');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPublicFeed = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*, books(*)')
        .eq('status', 'ATIVO')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      const formatted = (data || []).map((item) => ({
        id: item.id,
        book_id: item.book_id,
        title: item.books?.title || item.title || 'Sem título',
        author: item.books?.author || item.author || 'Autor não informado',
        cover:
          item.books?.cover_image_url?.split(',')[0] ||
          item.cover_url ||
          'https://covers.openlibrary.org/b/id/153253-M.jpg',
        modality: item.transaction_type || 'TROCA',
        price: item.price,
        condition: item.condition || 'Bom',
        neighborhood: addressInfo?.bairro || (cep ? `CEP ${cep}` : 'sua região'),
        genre: item.books?.genre || item.genre || 'Ficção',
      }));

      setBooks(formatted);
    } catch (error) {
      console.log('Error fetching public feed:', error);
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicFeed();
  }, []);

  const filteredBooks = books.filter((book) => {
    const matchesFilter =
      selectedFilter === 'todos' ||
      book.genre?.toLowerCase().includes(selectedFilter.toLowerCase());
    const term = searchText.trim().toLowerCase();
    const matchesSearch =
      !term ||
      book.title.toLowerCase().includes(term) ||
      book.author.toLowerCase().includes(term);
    return matchesFilter && matchesSearch;
  });

  const locationDisplay = addressInfo
    ? addressInfo.bairro || addressInfo.localidade || 'Sua região'
    : cep
      ? `CEP ${cep}`
      : 'sua região';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.8 }]}
          accessibilityLabel="Voltar"
        >
          <AppIcon name="chevron-back" size={22} color={COLORS.text} />
        </Pressable>

        <BrandLogo size="sm" />

        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={({ pressed }) => [styles.loginPillBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.loginHeaderBtn}>Entrar</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <PaperCard variant="tintBlue" padding={SPACING.lg} style={styles.barrierBanner}>
          <View style={styles.locationPill}>
            <AppIcon name="location-outline" size={14} color={COLORS.primary} />
            <Text style={styles.locationPillText}>Perto de {locationDisplay}</Text>
          </View>

          <Text style={styles.barrierTitle}>Descubra sua próxima história</Text>
          <Text style={styles.barrierSubtitle}>
            Crie uma conta grátis para reservar livros, negociar e conversar com leitores da sua região.
          </Text>

          <AppButton
            title="Criar conta agora"
            iconRight="arrow-forward"
            size="md"
            onPress={() =>
              navigation.navigate('SignUp', {
                onboardingObjectives: selectedObjectives,
                onboardingGenres: selectedGenres,
                onboardingCep: cep,
              })
            }
          />
        </PaperCard>

        <View style={styles.searchContainer}>
          <AppIcon name="search-outline" size={18} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar título, autor ou ISBN..."
            placeholderTextColor={COLORS.muted}
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {FILTERS.map((filter) => (
            <Chip
              key={filter.id}
              label={filter.label}
              selected={selectedFilter === filter.id}
              onPress={() => setSelectedFilter(filter.id)}
            />
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Disponíveis na comunidade</Text>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 28 }} />
        ) : filteredBooks.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Nenhum livro encontrado"
            description="Tente buscar outro título ou trocar a categoria selecionada."
          />
        ) : (
          <View style={styles.booksList}>
            {filteredBooks.map((book) => (
              <Pressable
                key={book.id}
                style={({ pressed }) => [styles.bookCard, pressed && { opacity: 0.9 }]}
                onPress={() => {
                  const realBookId =
                    book.book_id && String(book.book_id).includes('-') ? book.book_id : null;
                  navigation.navigate('SignUp', {
                    onboardingObjectives: selectedObjectives,
                    onboardingGenres: selectedGenres,
                    onboardingCep: cep,
                    interestedBookId: realBookId,
                  });
                }}
              >
                <Image source={{ uri: book.cover }} style={styles.bookCover} resizeMode="cover" />

                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle} numberOfLines={1}>
                    {book.title}
                  </Text>
                  <Text style={styles.bookAuthor} numberOfLines={1}>
                    {book.author}
                  </Text>

                  <View style={styles.badgeRow}>
                    <StatusBadge modality={book.modality} />
                    <StatusBadge label={book.condition} tone="neutral" />
                  </View>

                  {book.price ? (
                    <Text style={styles.priceText}>
                      R$ {Number(book.price).toFixed(2).replace('.', ',')}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.detailsPill}>
                  <Text style={styles.detailsPillText}>Ver</Text>
                  <AppIcon name="chevron-forward" size={14} color={COLORS.primary} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  circleBtn: {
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
  loginPillBtn: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginHeaderBtn: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
  scrollContent: { paddingHorizontal: SPACING.md, paddingBottom: 40, paddingTop: 4, gap: 14 },
  barrierBanner: { gap: 10 },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  locationPillText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary },
  barrierTitle: { fontFamily: FONTS.display, fontSize: 22, color: COLORS.text },
  barrierSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
    lineHeight: 20,
    marginBottom: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    height: 46,
    ...SHADOWS.paper,
  },
  searchInput: { flex: 1, fontFamily: FONTS.regular, fontSize: 14, color: COLORS.text },
  filtersRow: { gap: 8, paddingVertical: 2 },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 18, color: COLORS.text },
  booksList: { gap: 10 },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    ...SHADOWS.paper,
  },
  bookCover: {
    width: 62,
    height: 88,
    borderRadius: RADII.xs,
    marginRight: 12,
    backgroundColor: COLORS.surfaceMuted,
  },
  bookInfo: { flex: 1, paddingRight: 8 },
  bookTitle: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text, marginBottom: 2 },
  bookAuthor: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, marginBottom: 8 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  priceText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.secondary,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  detailsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  detailsPillText: { fontFamily: FONTS.semibold, fontSize: 12, color: COLORS.primary },
});
