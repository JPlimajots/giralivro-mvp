import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../services/supabase';
import { formatTransactionType } from '../constants/listing';
import { recommendListings, countGenres } from '../services/recommendation';
import { getAddressFromCep } from '../services/cep';

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [listings, setListings] = useState([]);
  const [recommendedListings, setRecommendedListings] = useState([]);
  const [userName, setUserName] = useState('');
  const [locationText, setLocationText] = useState('');
  const [loading, setLoading] = useState(true);

  const handleDislikeRecommendation = async (listingId) => {
    try {
      setRecommendedListings((prev) => prev.filter((item) => item.id !== listingId));
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('interacoes_usuario').insert({
          user_id: user.id,
          listing_id: listingId,
          tipo_interacao: 'DISLIKE'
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
      // Pegar dados do usuário logado
      const { data: { user } } = await supabase.auth.getUser();
      let favGenres = [];
      let userCoords = null;

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, zip_code, lat, lng')
          .eq('id', user.id)
          .maybeSingle();

        const name = profile?.full_name || user.user_metadata?.full_name || 'Leitor(a)';
        const zip = profile?.zip_code || user.user_metadata?.cep || user.user_metadata?.zip_code || '';
        // Os gêneros favoritos ficam nos metadados do usuário (salvos no cadastro), não na tabela profiles
        favGenres = user.user_metadata?.favorite_genres || [];
        if (profile?.lat != null && profile?.lng != null) userCoords = { lat: profile.lat, lng: profile.lng };
        setUserName(name.split(' ')[0].toUpperCase());

        if (zip) {
          console.log('📍 CEP detectado do usuário:', zip);
          // Define de imediato o fallback com o número do CEP para nunca ficar em branco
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

      // Buscar anúncios ativos com dados dos livros e a localização de quem anunciou
      const { data: listingsData, error } = await supabase
        .from('listings')
        .select('*, books(id, title, author, cover_image_url, genre, isbn), owner:profiles!listings_user_id_fkey(lat, lng)')
        .eq('status', 'ATIVO')
        .order('created_at', { ascending: false })
        .limit(150);

      if (error) throw error;
      const allActive = listingsData || [];
      setListings(allActive.slice(0, 20));

      // Recomendações personalizadas com justificativa (US-10): ver src/services/recommendation.js
      if (user && allActive.length > 0) {
        const [{ data: wishRows }, { data: interactions }] = await Promise.all([
          supabase.from('wishlist').select('book_id').eq('user_id', user.id),
          supabase
            .from('interacoes_usuario')
            .select('listing_id, tipo_interacao, listings(books(genre))')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(200),
        ]);
        const recs = recommendListings({
          listings: allActive,
          userId: user.id,
          favoriteGenres: favGenres,
          objectives: user.user_metadata?.objectives || [],
          wishlistBookIds: (wishRows || []).map((w) => w.book_id),
          userCoords,
          viewedGenres: countGenres(interactions || [], 'VISUALIZACAO'),
          dislikedGenres: countGenres(interactions || [], 'DISLIKE'),
          dislikedListingIds: (interactions || []).filter((i) => i.tipo_interacao === 'DISLIKE').map((i) => i.listing_id),
          limit: 10,
        });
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

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Logado */}
      <View style={styles.header}>
        <View style={styles.headerUser}>
          <Text style={styles.greetingEyebrow}>OLÁ, {userName || 'LEITOR(A)'}!</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
            {locationText ? (
              <Text style={styles.locationSub}>📍 Buscando perto de {locationText}</Text>
            ) : (
              <Text style={[styles.locationSub, { color: '#828282', fontStyle: 'italic' }]}>
                📍 CEP não cadastrado — toque para adicionar
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.headerIconsRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Search')} accessibilityLabel="Buscar livros">
            <Feather name="search" size={22} color="#333" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Profile')} accessibilityLabel="Meu perfil">
            <Feather name="user" size={22} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color="#1E88E5" style={{ marginVertical: 32 }} />
        ) : listings.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <MaterialCommunityIcons name="book-open-page-variant-outline" size={64} color="#BDBDBD" />
            <Text style={{ fontFamily: 'Nunito_700Bold', fontSize: 18, color: '#666', marginTop: 16 }}>
              Nenhum livro disponível ainda
            </Text>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: '#9E9E9E', marginTop: 8, textAlign: 'center', paddingHorizontal: 40 }}>
              Seja o primeiro a cadastrar um livro e iniciar a comunidade GiraLivro na sua região!
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: '#1E88E5', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24, marginTop: 20 }}
              onPress={() => navigation.navigate('AddBookPhoto')}
            >
              <Text style={{ fontFamily: 'Inter_600SemiBold', color: '#FFF', fontSize: 15 }}>Cadastrar Meu Primeiro Livro</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Seção Recomendados para Você com IA (US-10) */}
            {recommendedListings.length > 0 && (
              <View style={{ marginBottom: 20 }}>
                <View style={styles.sectionHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <MaterialCommunityIcons name="creation" size={18} color="#1E88E5" />
                    <Text style={styles.sectionTitle}>Recomendados para você</Text>
                  </View>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.carouselRow}>
                  {recommendedListings.map((listing) => (
                    <TouchableOpacity
                      key={`rec-${listing.id}`}
                      style={[styles.carouselCard, { borderColor: '#BBDEFB', borderWidth: 1 }]}
                      activeOpacity={0.85}
                      onPress={() => navigation.navigate('BookDetails', { book: { ...listing.books, ...listing } })}
                    >
                      <View style={{ position: 'relative' }}>
                        {listing.books?.cover_image_url ? (
                          <Image source={{ uri: listing.books.cover_image_url.split(',')[0] }} style={styles.cardCover} resizeMode="cover" />
                        ) : (
                          <View style={[styles.cardCover, { backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center' }]}>
                            <Feather name="book" size={32} color="#1E88E5" />
                          </View>
                        )}

                        {/* Botão X de dislike no canto superior da capa */}
                        <TouchableOpacity
                          style={styles.dislikeBadgeBtn}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleDislikeRecommendation(listing.id);
                          }}
                          accessibilityLabel="Não tenho interesse neste livro"
                          accessibilityRole="button"
                        >
                          <Feather name="x" size={14} color="#666" />
                        </TouchableOpacity>
                      </View>

                      {/* Motivo da Recomendação sem cortar */}
                      <View style={styles.recommendationBadge}>
                        <Text style={styles.recommendationBadgeText}>
                          {listing.reason}
                        </Text>
                      </View>

                      <Text style={styles.cardTitle} numberOfLines={1}>{listing.books?.title || 'Sem título'}</Text>
                      <Text style={styles.cardAuthor} numberOfLines={1}>{listing.books?.author || ''}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Livros Disponíveis */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Livros disponíveis</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Search')}>
                <Text style={styles.seeAllText}>Ver todos</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.carouselRow}>
              {listings.map((listing) => (
                <TouchableOpacity
                  key={listing.id}
                  style={styles.carouselCard}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('BookDetails', { book: { ...listing.books, ...listing } })}
                >
                  {listing.books?.cover_image_url ? (
                    <Image source={{ uri: listing.books?.cover_image_url ? listing.books.cover_image_url.split(',')[0] : '' }} style={styles.cardCover} resizeMode="cover" />
                  ) : (
                    <View style={[styles.cardCover, { backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center' }]}>
                      <Feather name="book" size={32} color="#1E88E5" />
                    </View>
                  )}
                  <View style={[
                    styles.cardBadges, 
                    listing.transaction_type === 'DOACAO' || listing.transaction_type === 'DOAÇÃO' 
                      ? styles.badgeGreen 
                      : listing.transaction_type === 'VENDA' 
                        ? styles.badgeOrange 
                        : styles.badgeBlue
                  ]}>
                    <Text style={[
                      styles.cardModality,
                      listing.transaction_type === 'DOACAO' || listing.transaction_type === 'DOAÇÃO' 
                        ? styles.badgeGreenText 
                        : listing.transaction_type === 'VENDA' 
                          ? styles.badgeOrangeText 
                          : styles.badgeBlueText
                    ]}>
                      {formatTransactionType(listing.transaction_type)}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={1}>{listing.books?.title || 'Sem título'}</Text>
                  <Text style={styles.cardAuthor} numberOfLines={1}>{listing.books?.author || ''}</Text>
                  
                  {/* Preços e Comparativo com Amazon no Card */}
                  <View style={{ marginTop: 4 }}>
                    {listing.books?.amazon_price && listing.price && Number(listing.books.amazon_price) > Number(listing.price) ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9E9E9E', textDecorationLine: 'line-through' }}>
                          R$ {Number(listing.books.amazon_price).toFixed(0)}
                        </Text>
                        <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 10, color: '#2E7D32' }}>
                          {Math.round(((Number(listing.books.amazon_price) - Number(listing.price)) / Number(listing.books.amazon_price)) * 100)}% OFF
                        </Text>
                      </View>
                    ) : null}

                    {listing.price ? (
                      <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: '#1B5E20' }}>
                        R$ {Number(listing.price).toFixed(2).replace('.', ',')}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}
      </ScrollView>

      {/* Bottom Bar de Navegação com aba de Mensagens e altura adaptável */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12), height: 72 + Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity style={styles.bottomTabActive} accessibilityLabel="Início">
          <Feather name="home" size={20} color="#1E88E5" />
          <Text style={styles.bottomTabActiveText}>Início</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomTab} onPress={() => navigation.navigate('ChatList')} accessibilityLabel="Mensagens">
          <Feather name="message-square" size={20} color="#9E9E9E" />
          <Text style={styles.bottomTabText}>Mensagens</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomTabFab} onPress={() => navigation.navigate('AddBookPhoto')} accessibilityLabel="Cadastrar Livro">
          <Feather name="plus" size={24} color="#FFF" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomTab} onPress={() => navigation.navigate('Wishlist')} accessibilityLabel="Wishlist">
          <Feather name="heart" size={20} color="#9E9E9E" />
          <Text style={styles.bottomTabText}>Wishlist</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomTab} onPress={() => navigation.navigate('Profile')} accessibilityLabel="Perfil">
          <Feather name="user" size={20} color="#9E9E9E" />
          <Text style={styles.bottomTabText}>Perfil</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  greetingEyebrow: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 20,
    color: '#212121',
    letterSpacing: -0.3,
  },
  locationSub: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  headerIconsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  iconBtn: {
    padding: 6,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 90,
    paddingTop: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    color: '#333',
  },
  seeAllText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#1E88E5',
  },
  carouselRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  carouselCard: {
    width: 160,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    marginRight: 14,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  cardCover: {
    width: '100%',
    height: 175,
    borderRadius: 10,
    marginBottom: 8,
  },
  dislikeBadgeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  recommendationBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  recommendationBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: '#1565C0',
  },
  cardBadges: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  badgeBlue: {
    backgroundColor: '#E3F2FD',
  },
  badgeBlueText: {
    color: '#1565C0',
  },
  badgeGreen: {
    backgroundColor: '#E8F5E9',
  },
  badgeGreenText: {
    color: '#2E7D32',
  },
  badgeOrange: {
    backgroundColor: '#FFF3E0',
  },
  badgeOrangeText: {
    color: '#E65100',
  },
  cardModality: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 0.3,
  },
  cardTitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: '#212121',
    lineHeight: 18,
  },
  cardAuthor: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  cardBtn: {
    backgroundColor: '#F5F5F6',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  cardBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#1E88E5',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    elevation: 8,
  },
  bottomTab: {
    alignItems: 'center',
  },
  bottomTabText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#9E9E9E',
    marginTop: 2,
  },
  bottomTabActive: {
    alignItems: 'center',
  },
  bottomTabActiveText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#1E88E5',
    marginTop: 2,
  },
  bottomTabFab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 4,
  },
});
