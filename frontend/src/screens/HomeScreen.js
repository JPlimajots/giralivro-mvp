import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../services/supabase';
import { getAddressFromCep } from '../services/cep';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import {
  AppIcon,
  PaperCard,
  Chip,
  StatusBadge,
  BottomTabBar,
  EmptyState,
} from '../components/ui';

const QUICK_MODALITIES = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'TROCA', label: 'Troca' },
  { key: 'VENDA', label: 'Venda' },
  { key: 'DOACAO', label: 'Doação' },
];

function formatFirstName(rawName) {
  if (!rawName) return 'Leitor(a)';
  const first = rawName.trim().split(' ')[0];
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export default function HomeScreen({ navigation }) {
  const [listings, setListings] = useState([]);
  const [recommendedListings, setRecommendedListings] = useState([]);
  const [userName, setUserName] = useState('');
  const [locationText, setLocationText] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedModality, setSelectedModality] = useState('TODOS');

  const handleDislikeRecommendation = async (listingId) => {
    try {
      setRecommendedListings((prev) => prev.filter((item) => item.id !== listingId));
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('interacoes_usuario').insert({
          user_id: user.id,
          listing_id: listingId,
          tipo_interacao: 'DISLIKE',
        });
      }
    } catch (e) {
      console.log('Erro ao registrar dislike:', e);
    }
  };

  const fetchHomeData = async (isInitial = false) => {
    if (isInitial || listings.length === 0) {
      setLoading(true);
    }
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let favGenres = [];

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, zip_code, favorite_genres')
          .eq('id', user.id)
          .maybeSingle();

        const name = profile?.full_name || user.user_metadata?.full_name || 'Leitor(a)';
        const zip = profile?.zip_code || user.user_metadata?.cep || user.user_metadata?.zip_code || '';
        favGenres = profile?.favorite_genres || [];
        setUserName(formatFirstName(name));

        if (zip) {
          setLocationText(`CEP ${zip}`);
          try {
            const addr = await getAddressFromCep(zip);
            if (addr?.formatted) {
              setLocationText(addr.formatted);
            }
          } catch (cepErr) {
            console.log('ViaCEP indisponível, mantendo número do CEP:', cepErr);
          }
        } else {
          setLocationText('');
        }
      }

      const { data: listingsData, error } = await supabase
        .from('listings')
        .select('*, books(id, title, author, cover_image_url, genre, isbn, amazon_price, amazon_url)')
        .eq('status', 'ATIVO')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      const allActive = listingsData || [];
      setListings(allActive);

      if (user && allActive.length > 0) {
        const normalizedFavs = favGenres.map((g) => g.toLowerCase());
        const recs = allActive
          .filter((item) => item.user_id !== user.id)
          .map((item) => {
            const g = (item.genre || item.books?.genre || '').toLowerCase();
            const matched = normalizedFavs.find((f) => g.includes(f) || f.includes(g));
            return {
              ...item,
              reason: matched
                ? `Porque você curte ${matched.charAt(0).toUpperCase() + matched.slice(1)}`
                : 'Perto de você',
            };
          })
          .slice(0, 10);
        setRecommendedListings(recs);
      }
    } catch (error) {
      console.log('Error fetching home data:', error);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchHomeData();
    }, [])
  );

  const filteredListings = useMemo(() => {
    if (selectedModality === 'TODOS') return listings;
    return listings.filter((item) => {
      const type = String(item.transaction_type || '').toUpperCase();
      if (selectedModality === 'DOACAO') return type.includes('DOA');
      return type.includes(selectedModality);
    });
  }, [listings, selectedModality]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Bento Paper Card (full-width, limpo) */}
        <PaperCard variant="default" padding={SPACING.md} radius={RADII.lg} style={styles.heroCard}>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
            accessibilityLabel="Alterar localização no perfil"
            style={styles.locationPill}
          >
            <AppIcon name="location-outline" size={14} color={COLORS.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {locationText || 'Adicionar CEP'}
            </Text>
            <AppIcon name="chevron-forward" size={13} color={COLORS.primary} />
          </Pressable>

          <Text style={styles.greetingTitle}>
            Olá, {userName || 'Leitor(a)'}!
          </Text>
        </PaperCard>

        {/* Barra de Busca + Botão de Filtro (Paper Cut Soft UI) */}
        <View style={styles.searchRow}>
          <Pressable
            onPress={() => navigation.navigate('Search')}
            accessibilityRole="button"
            accessibilityLabel="Buscar título, autor ou gênero"
            style={({ pressed }) => [styles.searchBar, pressed && styles.pressedSoft]}
          >
            <AppIcon name="search-outline" size={19} color={COLORS.muted} />
            <Text style={styles.searchPlaceholder} numberOfLines={1}>
              Buscar título, autor ou ISBN...
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Search', { openFilters: true })}
            accessibilityRole="button"
            accessibilityLabel="Abrir filtros de busca"
            style={({ pressed }) => [styles.filterIconBtn, pressed && styles.pressedSoft]}
          >
            <AppIcon name="options-outline" size={20} color={COLORS.primary} />
          </Pressable>
        </View>

        {/* Chips rápidos de modalidade */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {QUICK_MODALITIES.map((mod) => (
            <Chip
              key={mod.key}
              label={mod.label}
              selected={selectedModality === mod.key}
              onPress={() => setSelectedModality(mod.key)}
            />
          ))}
        </ScrollView>

        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : listings.length === 0 ? (
          <EmptyState
            icon="book-outline"
            title="Nenhum livro disponível ainda"
            description="Seja o primeiro a cadastrar um livro e iniciar a comunidade GiraLivro na sua região."
            actionLabel="Cadastrar meu primeiro livro"
            onAction={() => navigation.navigate('AddBookPhoto')}
            style={{ marginTop: SPACING.md }}
          />
        ) : (
          <>
            {/* Seção Recomendados para Você (US-10) */}
            {recommendedListings.length > 0 ? (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Recomendado hoje</Text>
                  <Text style={styles.sectionHint}>Para o seu perfil</Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recScrollContent}
                >
                  {recommendedListings.map((listing) => {
                    const coverUrl = listing.books?.cover_image_url
                      ? listing.books.cover_image_url.split(',')[0]
                      : null;

                    return (
                      <Pressable
                        key={`rec-${listing.id}`}
                        onPress={() =>
                          navigation.navigate('BookDetails', {
                            book: { ...listing.books, ...listing },
                          })
                        }
                        style={({ pressed }) => [
                          styles.recCard,
                          pressed && styles.pressedSoft,
                        ]}
                      >
                        <View style={styles.recCoverFrame}>
                          {coverUrl ? (
                            <Image
                              source={{ uri: coverUrl }}
                              style={styles.recCover}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.coverPlaceholder}>
                              <AppIcon name="book-outline" size={26} color={COLORS.primary} />
                            </View>
                          )}
                        </View>

                        <View style={styles.recInfo}>
                          <StatusBadge
                            label={listing.reason}
                            tone="secondary"
                            style={{ marginBottom: 6 }}
                          />
                          <Text style={styles.recTitle} numberOfLines={2}>
                            {listing.books?.title || 'Sem título'}
                          </Text>
                          <Text style={styles.recAuthor} numberOfLines={1}>
                            {listing.books?.author || 'Autor não informado'}
                          </Text>
                          <View style={styles.recActionRow}>
                            <Text style={styles.recActionText}>Ver exemplar</Text>
                            <AppIcon name="arrow-forward" size={14} color={COLORS.primary} />
                          </View>
                        </View>

                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleDislikeRecommendation(listing.id);
                          }}
                          hitSlop={10}
                          accessibilityRole="button"
                          accessibilityLabel="Não tenho interesse neste livro"
                          style={({ pressed }) => [
                            styles.dismissBtn,
                            pressed && { opacity: 0.7 },
                          ]}
                        >
                          <AppIcon name="close" size={15} color={COLORS.subtitle} />
                        </Pressable>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Explore a estante — Bento Grid 2 colunas */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Explore a estante</Text>
                <Pressable
                  onPress={() => navigation.navigate('Search')}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.seeAllText}>Ver todos</Text>
                </Pressable>
              </View>

              {filteredListings.length === 0 ? (
                <PaperCard variant="muted" padding={SPACING.lg} style={{ alignItems: 'center' }}>
                  <Text style={styles.filterEmptyText}>
                    Nenhum livro encontrado nessa modalidade no momento.
                  </Text>
                </PaperCard>
              ) : (
                <View style={styles.bentoGrid}>
                  {filteredListings.map((listing) => {
                    const coverUrl = listing.books?.cover_image_url
                      ? listing.books.cover_image_url.split(',')[0]
                      : null;
                    const hasDiscount =
                      listing.books?.amazon_price &&
                      listing.price &&
                      Number(listing.books.amazon_price) > Number(listing.price);
                    const discountPct = hasDiscount
                      ? Math.round(
                        ((Number(listing.books.amazon_price) - Number(listing.price)) /
                          Number(listing.books.amazon_price)) *
                        100
                      )
                      : 0;

                    return (
                      <Pressable
                        key={listing.id}
                        onPress={() =>
                          navigation.navigate('BookDetails', {
                            book: { ...listing.books, ...listing },
                          })
                        }
                        style={({ pressed }) => [
                          styles.gridCard,
                          pressed && styles.pressedSoft,
                        ]}
                      >
                        <View style={styles.gridCoverWrap}>
                          {coverUrl ? (
                            <Image
                              source={{ uri: coverUrl }}
                              style={styles.gridCover}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.coverPlaceholder}>
                              <AppIcon name="book-outline" size={30} color={COLORS.primary} />
                            </View>
                          )}
                          <View style={styles.floatingBadge}>
                            <StatusBadge modality={listing.transaction_type} />
                          </View>
                        </View>

                        <View style={styles.gridBody}>
                          <Text style={styles.gridTitle} numberOfLines={2}>
                            {listing.books?.title || 'Sem título'}
                          </Text>
                          <Text style={styles.gridAuthor} numberOfLines={1}>
                            {listing.books?.author || 'Autor não informado'}
                          </Text>

                          <View style={styles.priceFooter}>
                            {hasDiscount ? (
                              <View style={styles.discountRow}>
                                <Text style={styles.oldPrice}>
                                  R$ {Number(listing.books.amazon_price).toFixed(0)}
                                </Text>
                                <Text style={styles.discountBadgeText}>-{discountPct}%</Text>
                              </View>
                            ) : null}

                            {listing.price && Number(listing.price) > 0 ? (
                              <Text style={styles.priceText}>
                                R$ {Number(listing.price).toFixed(2).replace('.', ',')}
                              </Text>
                            ) : (
                              <Text style={styles.modalityHintText} numberOfLines={1}>
                                {String(listing.transaction_type || '').toUpperCase().includes('DOA')
                                  ? 'Gratuito'
                                  : 'Combinar troca'}
                              </Text>
                            )}
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <BottomTabBar navigation={navigation} activeTab="HomeLogado" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 112,
  },
  heroCard: {
    marginBottom: SPACING.sm,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    marginBottom: 8,
  },
  locationText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.primary,
    maxWidth: 230,
  },
  greetingTitle: {
    fontFamily: FONTS.display,
    fontSize: 24,
    lineHeight: 30,
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    ...SHADOWS.paper,
  },
  searchPlaceholder: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.muted,
  },
  filterIconBtn: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.paper,
  },
  chipsRow: {
    gap: SPACING.xs,
    paddingVertical: 4,
    marginBottom: SPACING.md,
  },
  loaderBox: {
    paddingVertical: 56,
    alignItems: 'center',
  },
  sectionBlock: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  sectionHint: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.primary,
  },
  seeAllText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    color: COLORS.primary,
  },
  recScrollContent: {
    gap: SPACING.sm,
    paddingRight: SPACING.xs,
  },
  recCard: {
    width: 308,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    position: 'relative',
    ...SHADOWS.paper,
  },
  recCoverFrame: {
    width: 74,
    height: 102,
    borderRadius: RADII.sm,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
    marginRight: 12,
  },
  recCover: {
    width: '100%',
    height: '100%',
  },
  recInfo: {
    flex: 1,
    paddingRight: 22,
  },
  recTitle: {
    fontFamily: FONTS.title,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.text,
  },
  recAuthor: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.subtitle,
    marginTop: 2,
    marginBottom: 8,
  },
  recActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recActionText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.primary,
  },
  dismissBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SPACING.sm,
  },
  gridCard: {
    width: '48.2%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    ...SHADOWS.paper,
  },
  gridCoverWrap: {
    width: '100%',
    aspectRatio: 0.78,
    borderRadius: RADII.sm,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
    position: 'relative',
    marginBottom: 10,
  },
  gridCover: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
  },
  floatingBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  gridBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  gridTitle: {
    fontFamily: FONTS.title,
    fontSize: 14,
    lineHeight: 19,
    color: COLORS.text,
  },
  gridAuthor: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.subtitle,
    marginTop: 2,
  },
  priceFooter: {
    marginTop: 8,
  },
  discountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  oldPrice: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.muted,
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
  discountBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  priceText: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.secondary,
    fontVariant: ['tabular-nums'],
  },
  modalityHintText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.primary,
  },
  filterEmptyText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.subtitle,
    textAlign: 'center',
  },
  pressedSoft: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
