import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import {
  AppHeader,
  AppIcon,
  PaperCard,
  AppButton,
  StatusBadge,
  EmptyState,
} from '../components/ui';

export default function MyVirtualShelfScreen({ navigation }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('DISPONIVEIS');
  const isFocused = useIsFocused();

  const fetchMyListings = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('listings')
        .select('*, books(id, title, author, cover_image_url, genre)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setListings(data || []);
    } catch (error) {
      console.log('Error fetching my listings:', error);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchMyListings();
    }
  }, [isFocused]);

  const countDisponiveis = listings.filter((i) => {
    const s = (i.status || '').toUpperCase();
    return s === 'DISPONÍVEL' || s === 'DISPONIVEL' || s === 'ATIVO' || s === 'PUBLICADO' || !i.status;
  }).length;

  const countReservados = listings.filter(
    (i) => (i.status || '').toUpperCase() === 'RESERVADO'
  ).length;

  const countHistorico = listings.filter((i) => {
    const s = (i.status || '').toUpperCase();
    return s === 'TROCADO' || s === 'VENDIDO' || s === 'DOADO' || s === 'NEGOCIADO';
  }).length;

  const filteredListings = listings.filter((item) => {
    const st = (item.status || 'Disponível').toUpperCase();
    if (activeTab === 'DISPONIVEIS') {
      return st === 'DISPONÍVEL' || st === 'DISPONIVEL' || st === 'ATIVO' || st === 'PUBLICADO';
    }
    if (activeTab === 'RESERVADOS') return st === 'RESERVADO';
    if (activeTab === 'HISTORICO') {
      return st === 'TROCADO' || st === 'VENDIDO' || st === 'DOADO' || st === 'NEGOCIADO';
    }
    return true;
  });

  const handleMarkAsTraded = async (id) => {
    try {
      const { error } = await supabase
        .from('listings')
        .update({ status: 'NEGOCIADO', updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      Alert.alert('Sucesso', 'Anúncio marcado como Negociado!');
      fetchMyListings();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível alterar o status do anúncio.');
    }
  };

  const handleDeleteListing = async (id) => {
    Alert.alert('Excluir Anúncio', 'Deseja realmente remover este anúncio?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('listings').delete().eq('id', id);
            if (error) throw error;
            Alert.alert('Removido', 'Anúncio excluído com sucesso!');
            fetchMyListings();
          } catch (e) {
            Alert.alert('Erro', 'Não foi possível excluir o anúncio.');
          }
        },
      },
    ]);
  };

  const count = listings.length;
  const paperKg = (count * 0.4).toFixed(1).replace('.', ',');

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader
        title="Estante virtual"
        onBack={() => navigation.navigate('HomeLogado')}
        rightElement={
          <Pressable
            onPress={() => navigation.navigate('AddBookPhoto')}
            accessibilityLabel="Adicionar livro"
            style={({ pressed }) => [styles.addIconBtn, pressed && { opacity: 0.85 }]}
          >
            <AppIcon name="add" size={22} color={COLORS.white} />
          </Pressable>
        }
      />

      {/* Segmentador Paper Cut (US-08) */}
      <View style={styles.segmentedWrap}>
        <View style={styles.segmentedBar}>
          {[
            { key: 'DISPONIVEIS', label: `Ativos (${countDisponiveis})` },
            { key: 'RESERVADOS', label: `Reservados (${countReservados})` },
            { key: 'HISTORICO', label: `Histórico (${countHistorico})` },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.segItem, active && styles.segItemActive]}
                onPress={() => setActiveTab(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.segText, active && styles.segTextActive]} numberOfLines={1}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 32 }} />
        ) : filteredListings.length === 0 ? (
          <EmptyState
            icon="albums-outline"
            title="Nenhum exemplar nesta aba"
            description={
              activeTab === 'DISPONIVEIS'
                ? 'Você não possui livros ativos anunciados no momento.'
                : activeTab === 'RESERVADOS'
                  ? 'Você não tem nenhum exemplar reservado no momento.'
                  : 'Nenhuma negociação concluída no histórico ainda.'
            }
          />
        ) : (
          <View style={styles.listingsList}>
            {filteredListings.map((item) => {
              const book = item.books || {};
              const title = book.title || item.title || 'Sem título';
              const author = book.author || item.author || '';
              const cover = book.cover_image_url || item.cover_url;
              const coverUri = cover ? cover.split(',')[0] : null;
              const isHistory = activeTab === 'HISTORICO';

              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
                  onPress={() => navigation.navigate('BookDetails', { listing: item })}
                >
                  <View style={styles.coverWrap}>
                    {coverUri ? (
                      <Image source={{ uri: coverUri }} style={styles.cover} resizeMode="cover" />
                    ) : (
                      <View style={styles.coverFallback}>
                        <AppIcon name="book-outline" size={26} color={COLORS.primary} />
                      </View>
                    )}
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.badgeTopRow}>
                      <StatusBadge
                        label={item.status || 'ATIVO'}
                        tone={isHistory ? 'neutral' : activeTab === 'RESERVADOS' ? 'accent' : 'secondary'}
                      />
                      <StatusBadge modality={item.transaction_type} />
                    </View>

                    <Text style={styles.bookTitle} numberOfLines={1}>
                      {title}
                    </Text>
                    <Text style={styles.bookAuthor} numberOfLines={1}>
                      {author}
                    </Text>

                    {item.price ? (
                      <Text style={styles.priceText}>
                        R$ {Number(item.price).toFixed(2).replace('.', ',')}
                      </Text>
                    ) : null}

                    <View style={styles.actionsRow}>
                      {!isHistory ? (
                        <Pressable
                          style={styles.negociadoBtn}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleMarkAsTraded(item.id);
                          }}
                        >
                          <AppIcon name="checkmark-done-outline" size={14} color={COLORS.primary} />
                          <Text style={styles.negociadoText}>Negociado</Text>
                        </Pressable>
                      ) : null}

                      <View style={styles.iconActions}>
                        <Pressable
                          style={styles.smallIconBtn}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            navigation.navigate('EditListing', { listing: item });
                          }}
                          accessibilityLabel="Editar anúncio"
                        >
                          <AppIcon name="create-outline" size={18} color={COLORS.primary} />
                        </Pressable>

                        <Pressable
                          style={[styles.smallIconBtn, { backgroundColor: COLORS.dangerLight }]}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleDeleteListing(item.id);
                          }}
                          accessibilityLabel="Excluir anúncio"
                        >
                          <AppIcon name="trash-outline" size={18} color={COLORS.danger} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Bento Card: Impacto Positivo */}
        <PaperCard variant="tintGreen" padding={SPACING.lg}>
          <View style={styles.impactHeaderRow}>
            <AppIcon name="leaf-outline" size={18} color={COLORS.secondary} />
            <Text style={styles.impactHeader}>Seu impacto positivo</Text>
          </View>
          <View style={styles.bentoMetrics}>
            <View style={styles.metricTile}>
              <Text style={styles.metricVal}>{count}</Text>
              <Text style={styles.metricTxt}>
                {count === 1 ? 'Livro circulado' : 'Livros circulados'}
              </Text>
            </View>
            <View style={styles.metricTile}>
              <Text style={styles.metricVal}>~{paperKg} kg</Text>
              <Text style={styles.metricTxt}>Papel poupado</Text>
            </View>
          </View>
        </PaperCard>

        {/* Bento Card: Incentivo */}
        <PaperCard variant="tintBlue" padding={SPACING.lg}>
          <Text style={styles.incentiveTitle}>Tem mais livros parados?</Text>
          <Text style={styles.incentiveSub}>
            Ajude outros leitores e ganhe espaço em casa disponibilizando seus exemplares.
          </Text>
          <AppButton
            title="Publicar outro livro"
            icon="add-circle-outline"
            size="md"
            onPress={() => navigation.navigate('AddBookPhoto')}
          />
        </PaperCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  addIconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.paper,
  },
  segmentedWrap: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segItemActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.paper,
  },
  segText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.subtitle,
    fontVariant: ['tabular-nums'],
  },
  segTextActive: {
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 40,
    paddingTop: SPACING.sm,
    gap: 14,
  },
  listingsList: { gap: 12 },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  coverWrap: {
    width: 72,
    height: 102,
    borderRadius: RADII.sm,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
    marginRight: 12,
  },
  cover: { width: '100%', height: '100%' },
  coverFallback: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: { flex: 1 },
  badgeTopRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  bookTitle: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text },
  bookAuthor: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, marginTop: 1 },
  priceText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.secondary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  negociadoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  negociadoText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.primary,
  },
  iconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 'auto',
  },
  smallIconBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  impactHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  impactHeader: {
    fontFamily: FONTS.title,
    fontSize: 16,
    color: COLORS.secondary,
  },
  bentoMetrics: {
    flexDirection: 'row',
    gap: 10,
  },
  metricTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#CBE7D3',
  },
  metricVal: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: COLORS.secondary,
    fontVariant: ['tabular-nums'],
  },
  metricTxt: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.subtitle,
    marginTop: 2,
  },
  incentiveTitle: {
    fontFamily: FONTS.title,
    fontSize: 17,
    color: COLORS.primary,
    marginBottom: 4,
  },
  incentiveSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
    lineHeight: 20,
    marginBottom: 14,
  },
});
