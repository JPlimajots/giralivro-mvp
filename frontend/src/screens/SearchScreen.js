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
import { getAddressFromCep } from '../services/cep';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, StatusBadge, EmptyState } from '../components/ui';
import FilterBottomSheet from './FilterBottomSheet';

export default function SearchScreen({ navigation, route }) {
  const [queryText, setQueryText] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationTagText, setLocationTagText] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(
    Boolean(route?.params?.openFilters)
  );
  const [appliedFilters, setAppliedFilters] = useState({
    genre: null,
    modality: null,
    maxDistance: null,
  });

  useEffect(() => {
    const fetchUserLoc = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('zip_code')
            .eq('id', user.id)
            .single();
          const zip = profile?.zip_code || user.user_metadata?.cep;
          if (zip) {
            const addr = await getAddressFromCep(zip);
            setLocationTagText(addr?.formatted || `CEP ${zip}`);
          } else {
            setLocationTagText('');
          }
        }
      } catch (e) {}
    };
    fetchUserLoc();
  }, []);

  const performSearch = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('listings')
        .select('*, books(*)')
        .eq('status', 'ATIVO')
        .order('created_at', { ascending: false });

      if (appliedFilters.modality && appliedFilters.modality !== 'todas') {
        const normalizedMod = appliedFilters.modality.replace('Ç', 'C').replace('Ã', 'A');
        query = query.ilike('transaction_type', `%${normalizedMod.slice(0, 3)}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      let filtered = data || [];

      if (appliedFilters.genre && appliedFilters.genre !== 'todos') {
        const gTerm = appliedFilters.genre.toLowerCase();
        filtered = filtered.filter((item) => {
          const g = (item.books?.genre || item.genre || '').toLowerCase();
          return g.includes(gTerm);
        });
      }

      if (queryText.trim()) {
        const term = queryText.trim().toLowerCase();
        filtered = filtered.filter((item) => {
          const title = item.books?.title?.toLowerCase() || '';
          const author = item.books?.author?.toLowerCase() || '';
          const isbn = item.books?.isbn || '';
          return title.includes(term) || author.includes(term) || isbn.includes(term);
        });
      }

      setResults(filtered);
    } catch (error) {
      console.log('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    performSearch();
  }, [appliedFilters]);

  const activeFilterCount = [
    appliedFilters.modality,
    appliedFilters.genre,
    appliedFilters.maxDistance,
  ].filter(Boolean).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header com Busca Paper Cut e Botão de Filtros */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressedSoft]}
          accessibilityLabel="Voltar para a tela anterior"
          accessibilityRole="button"
        >
          <AppIcon name="chevron-back" size={22} color={COLORS.text} />
        </Pressable>

        <View style={styles.searchInputContainer}>
          <AppIcon name="search-outline" size={18} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar obra, autor ou ISBN..."
            placeholderTextColor={COLORS.muted}
            value={queryText}
            onChangeText={setQueryText}
            onSubmitEditing={performSearch}
            returnKeyType="search"
            accessibilityLabel="Campo de busca de livros"
          />
          {queryText.length > 0 ? (
            <Pressable
              onPress={() => {
                setQueryText('');
                setTimeout(performSearch, 0);
              }}
              hitSlop={8}
              accessibilityLabel="Limpar busca"
            >
              <AppIcon name="close-circle" size={18} color={COLORS.muted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.filterBtn,
            activeFilterCount > 0 && styles.filterBtnActive,
            pressed && styles.pressedSoft,
          ]}
          onPress={() => setFilterModalVisible(true)}
          accessibilityLabel="Filtrar resultados de busca"
          accessibilityRole="button"
        >
          <AppIcon
            name="options-outline"
            size={20}
            color={activeFilterCount > 0 ? COLORS.white : COLORS.primary}
          />
          {activeFilterCount > 0 ? (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.resultsInfoRow}>
          <Text style={styles.resultsCountText}>
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          </Text>

          <Pressable
            onPress={() => navigation.navigate('Profile')}
            accessibilityLabel="Alterar localização ou CEP no perfil"
            accessibilityRole="button"
            style={styles.locationChip}
          >
            <AppIcon name="location-outline" size={13} color={COLORS.primary} />
            <Text style={styles.locationTag} numberOfLines={1}>
              {locationTagText || 'Adicionar CEP'}
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 40 }} />
        ) : results.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Nenhum livro encontrado"
            description="Tente buscar por outro título, autor, ISBN ou ajuste os filtros selecionados."
            actionLabel={activeFilterCount > 0 ? 'Limpar filtros' : undefined}
            onAction={
              activeFilterCount > 0
                ? () => setAppliedFilters({ genre: null, modality: null, maxDistance: null })
                : undefined
            }
          />
        ) : (
          <View style={styles.resultsList}>
            {results.map((item) => {
              const coverUrl = item.books?.cover_image_url
                ? item.books.cover_image_url.split(',')[0]
                : null;

              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [styles.bookCard, pressed && styles.pressedSoft]}
                  onPress={() =>
                    navigation.navigate('BookDetails', {
                      book: { ...item.books, ...item },
                    })
                  }
                >
                  <View style={styles.bookCoverWrap}>
                    {coverUrl ? (
                      <Image
                        source={{ uri: coverUrl }}
                        style={styles.bookCover}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.coverFallback}>
                        <AppIcon name="book-outline" size={24} color={COLORS.primary} />
                      </View>
                    )}
                  </View>

                  <View style={styles.bookInfo}>
                    <Text style={styles.bookTitle} numberOfLines={2}>
                      {item.books?.title || 'Sem título'}
                    </Text>
                    <Text style={styles.bookAuthor} numberOfLines={1}>
                      {item.books?.author || 'Autor não informado'}
                    </Text>

                    <View style={styles.badgeRow}>
                      <StatusBadge modality={item.transaction_type} />
                      {item.condition ? (
                        <StatusBadge label={item.condition} tone="neutral" />
                      ) : null}
                    </View>

                    {item.price && Number(item.price) > 0 ? (
                      <Text style={styles.priceText}>
                        R$ {Number(item.price).toFixed(2).replace('.', ',')}
                      </Text>
                    ) : null}
                  </View>

                  <AppIcon name="chevron-forward" size={18} color={COLORS.muted} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FilterBottomSheet
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        currentFilters={appliedFilters}
        onApply={(newFilters) => setAppliedFilters(newFilters)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.xs,
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.paper,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
    ...SHADOWS.paper,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.text,
  },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    ...SHADOWS.paper,
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.secondary,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.white,
    fontVariant: ['tabular-nums'],
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 40,
    paddingTop: SPACING.xs,
  },
  resultsInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: 8,
  },
  resultsCountText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    color: COLORS.subtitle,
    fontVariant: ['tabular-nums'],
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    maxWidth: '62%',
  },
  locationTag: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.primary,
  },
  resultsList: {
    gap: SPACING.sm,
  },
  bookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  bookCoverWrap: {
    width: 68,
    height: 94,
    borderRadius: RADII.sm,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
    marginRight: 14,
  },
  bookCover: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookInfo: {
    flex: 1,
    paddingRight: 8,
  },
  bookTitle: {
    fontFamily: FONTS.title,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.text,
  },
  bookAuthor: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
    marginTop: 2,
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  priceText: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.secondary,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  pressedSoft: {
    opacity: 0.88,
  },
});
