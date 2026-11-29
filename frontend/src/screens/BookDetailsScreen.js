import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
  Alert,
  Share,
  Linking,
  Dimensions,
  ActivityIndicator,
  Modal,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { getOrCreateConversation } from '../services/chatService';
import { getAddressFromCep } from '../services/cep';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, PaperCard, StatusBadge, AppButton } from '../components/ui';

const { width: screenWidth } = Dimensions.get('window');

function formatConditionLabel(raw = '') {
  const map = {
    NOVO: 'Novo',
    EXCELENTE: 'Excelente',
    BOM: 'Bom',
    RUIM: 'Ruim',
    PESSIMO: 'Péssimo',
    PÉSSIMO: 'Péssimo',
    COM_MARCAS: 'Com marcas',
  };
  const key = String(raw || '').trim().toUpperCase();
  return map[key] || raw || 'Excelente';
}

export default function BookDetailsScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const listing = route.params?.listing || route.params?.book;
  const [favorite, setFavorite] = useState(false);
  const [seller, setSeller] = useState(null);
  const [sellerLocation, setSellerLocation] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const [startingChat, setStartingChat] = useState(false);

  // Modal de Fotos em Tela Cheia
  const [modalVisible, setModalVisible] = useState(false);
  const [fullscreenIndex, setFullscreenIndex] = useState(0);

  // Preço de referência da Amazon
  const [amazonPrice, setAmazonPrice] = useState(
    listing?.books?.amazon_price || listing?.amazon_price || null
  );
  const [amazonUrl, setAmazonUrl] = useState(
    listing?.books?.amazon_url || listing?.amazon_url || ''
  );
  const [loadingAmazonPrice, setLoadingAmazonPrice] = useState(false);

  useEffect(() => {
    const fetchSellerInfo = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (listing?.user_id) {
        try {
          const { data } = await supabase
            .from('profiles')
            .select('full_name, whatsapp, zip_code')
            .eq('id', listing.user_id)
            .single();

          if (data) {
            setSeller(data);
            if (data.zip_code) {
              try {
                const addr = await getAddressFromCep(data.zip_code);
                if (addr?.formatted) setSellerLocation(addr.formatted);
              } catch (e) {}
            }
          }
        } catch (e) {
          console.log('Error fetching seller info:', e);
        }
      }
    };
    fetchSellerInfo();
  }, [listing]);

  useEffect(() => {
    const bookIsbn = listing?.books?.isbn || listing?.isbn;
    if (bookIsbn && !amazonPrice) {
      const fetchPrice = async () => {
        try {
          setLoadingAmazonPrice(true);
          const cleanIsbn = String(bookIsbn).replace(/\D/g, '');
          const visionEnv = process.env.EXPO_PUBLIC_VISION_API_URL;
          if (!visionEnv) return;
          const vercelBase = visionEnv.replace(/\/api\/avaliar-condicao$/, '');

          const res = await fetch(`${vercelBase}/api/preco-amazon?isbn=${cleanIsbn}`);
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.amazon_price) {
              setAmazonPrice(data.amazon_price);
              setAmazonUrl(data.amazon_url || `https://www.amazon.com.br/dp/${cleanIsbn}`);
            }
          }
        } catch (e) {
          console.log('[BookDetails] Erro ao buscar preço Amazon:', e?.message || e);
        } finally {
          setLoadingAmazonPrice(false);
        }
      };
      fetchPrice();
    }
  }, [listing]);

  if (!listing) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <AppIcon name="alert-circle-outline" size={40} color={COLORS.muted} />
        <Text style={styles.errorText}>Anúncio não encontrado.</Text>
        <AppButton title="Voltar" onPress={() => navigation.goBack()} size="md" />
      </SafeAreaView>
    );
  }

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Confira este livro no GiraLivro: "${listing.title || listing.books?.title}" de ${listing.author || listing.books?.author}!`,
      });
    } catch (error) {
      console.log('Erro ao compartilhar:', error);
    }
  };

  const title = listing.title || listing.books?.title || 'Sem título';
  const author = listing.author || listing.books?.author || 'Autor não informado';
  const rawCover =
    listing.cover_image_url ||
    listing.books?.cover_image_url ||
    listing.cover ||
    listing.cover_url ||
    '';
  const images = rawCover.includes(',') ? rawCover.split(',') : rawCover ? [rawCover] : [];
  const bookGenre = listing.books?.genre || listing.genre || 'Não especificado';
  const genreList = String(bookGenre)
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean);
  const bookIsbn = listing.books?.isbn || listing.isbn || '';
  const modality = listing.transaction_type || listing.modality || 'DISPONÍVEL';
  const condition = formatConditionLabel(listing.condition || 'Excelente');
  const price = listing.price;
  const formattedPrice =
    modality === 'DOACAO' || modality === 'DOAÇÃO'
      ? 'Gratuito (doação)'
      : modality === 'TROCA'
        ? 'Disponível para troca'
        : modality === 'VENDA OU TROCA'
          ? `R$ ${Number(price || 0).toFixed(2).replace('.', ',')} ou troca`
          : price
            ? `R$ ${Number(price).toFixed(2).replace('.', ',')}`
            : 'Disponível';

  const handleStartChat = async () => {
    if (!currentUser) {
      Alert.alert(
        'Login Necessário',
        'Você precisa estar logado para conversar sobre este livro.',
        [
          { text: 'Fazer Login', onPress: () => navigation.navigate('Login') },
          { text: 'Cancelar', style: 'cancel' },
        ]
      );
      return;
    }

    if (currentUser.id === listing.user_id) {
      Alert.alert('Atenção', 'Este anúncio é seu!');
      return;
    }

    setStartingChat(true);
    try {
      const conversa = await getOrCreateConversation(listing.id, listing.user_id);
      navigation.navigate('ChatConversation', { conversa, listing });
    } catch (err) {
      Alert.alert('Erro ao abrir chat', err.message || 'Não foi possível iniciar a conversa.');
    } finally {
      setStartingChat(false);
    }
  };

  const isOwner = currentUser?.id === listing?.user_id;
  const isAvailable =
    listing?.status === 'Disponível' || listing?.status === 'ATIVO' || !listing?.status;
  const sellerInitial = (seller?.full_name || 'L').trim().charAt(0).toUpperCase();

  const goToSlide = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= images.length) return;
    setActiveSlide(nextIdx);
  };

  const goToFullscreenSlide = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= images.length) return;
    setFullscreenIndex(nextIdx);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Barra superior limpa */}
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressedSoft]}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Voltar para a tela anterior"
          accessibilityRole="button"
        >
          <AppIcon name="chevron-back" size={22} color={COLORS.text} />
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressedSoft]}
            onPress={() => setFavorite(!favorite)}
            accessibilityLabel={favorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
            accessibilityRole="button"
          >
            <AppIcon
              name={favorite ? 'heart' : 'heart-outline'}
              size={21}
              color={favorite ? COLORS.danger : COLORS.text}
            />
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressedSoft]}
            onPress={handleShare}
            accessibilityLabel="Compartilhar este anúncio"
            accessibilityRole="button"
          >
            <AppIcon name="share-outline" size={20} color={COLORS.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Galeria em Moldura Paper Cut */}
        <View style={styles.galleryCard}>
          <View style={styles.galleryStage}>
            {images.length > 0 ? (
              <Pressable
                onPress={() => {
                  setFullscreenIndex(activeSlide);
                  setModalVisible(true);
                }}
                accessibilityLabel="Ver foto em tela cheia"
                style={styles.slideWrap}
              >
                <Image
                  key={`gallery-img-${activeSlide}`}
                  source={{ uri: images[activeSlide] }}
                  style={styles.framedCover}
                  resizeMode="cover"
                />
              </Pressable>
            ) : (
              <View style={styles.emptyCoverBox}>
                <AppIcon name="book-outline" size={56} color={COLORS.primary} />
              </View>
            )}

            {images.length > 1 ? (
              <>
                <Pressable
                  onPress={() => goToSlide(activeSlide - 1)}
                  disabled={activeSlide === 0}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Foto anterior"
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    styles.arrowLeft,
                    activeSlide === 0 && styles.arrowDisabled,
                    pressed && activeSlide > 0 && styles.pressedSoft,
                  ]}
                >
                  <AppIcon
                    name="chevron-back"
                    size={20}
                    color={activeSlide === 0 ? COLORS.disabled : COLORS.text}
                  />
                </Pressable>

                <Pressable
                  onPress={() => goToSlide(activeSlide + 1)}
                  disabled={activeSlide === images.length - 1}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Próxima foto"
                  style={({ pressed }) => [
                    styles.arrowBtn,
                    styles.arrowRight,
                    activeSlide === images.length - 1 && styles.arrowDisabled,
                    pressed && activeSlide < images.length - 1 && styles.pressedSoft,
                  ]}
                >
                  <AppIcon
                    name="chevron-forward"
                    size={20}
                    color={activeSlide === images.length - 1 ? COLORS.disabled : COLORS.text}
                  />
                </Pressable>
              </>
            ) : null}
          </View>

          {images.length > 1 ? (
            <View style={styles.pagination}>
              {images.map((_, i) => (
                <Pressable
                  key={i}
                  onPress={() => goToSlide(i)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Ir para foto ${i + 1}`}
                  style={[styles.dot, i === activeSlide && styles.dotActive]}
                />
              ))}
            </View>
          ) : null}
        </View>

        {/* Bloco Principal de Título & Badges */}
        <PaperCard variant="default" padding={SPACING.lg} style={styles.sectionCard}>
          <View style={styles.badgeRow}>
            <StatusBadge modality={modality} />
            <StatusBadge
              label={`Estado: ${condition}`}
              tone="neutral"
              icon="checkmark-circle-outline"
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.author}>por {author}</Text>

          {/* Bloco de Preço + Ancoragem Amazon */}
          {amazonPrice && price && Number(price) > 0 ? (
            <View style={styles.offerBox}>
              <View style={styles.offerTopRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.oldPriceRow}>
                    <Text style={styles.strikethroughPrice}>
                      Novo R$ {Number(amazonPrice).toFixed(2).replace('.', ',')}
                    </Text>
                    {Number(amazonPrice) > Number(price) ? (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountText}>
                          -
                          {Math.round(
                            ((Number(amazonPrice) - Number(price)) / Number(amazonPrice)) * 100
                          )}
                          %
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.mainPriceHighlight}>
                    R$ {Number(price).toFixed(2).replace('.', ',')}
                  </Text>
                </View>

                {Number(amazonPrice) > Number(price) ? (
                  <View style={styles.savingsBox}>
                    <Text style={styles.savingsLabel}>VOCÊ ECONOMIZA</Text>
                    <Text style={styles.savingsValue}>
                      R$ {(Number(amazonPrice) - Number(price)).toFixed(2).replace('.', ',')}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                style={({ pressed }) => [styles.amazonBar, pressed && { opacity: 0.75 }]}
                onPress={() => amazonUrl && Linking.openURL(amazonUrl)}
                accessibilityLabel="Ver preço de referência na Amazon"
                accessibilityRole="button"
              >
                <View style={styles.amazonBarLeft}>
                  <AppIcon name="pricetag-outline" size={14} color={COLORS.subtitle} />
                  <Text style={styles.amazonBarText}>
                    Preço oficial do exemplar novo na Amazon
                  </Text>
                </View>
                <AppIcon name="open-outline" size={14} color={COLORS.primary} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.simplePriceWrap}>
              <Text style={styles.simplePriceText}>{formattedPrice}</Text>
              {amazonPrice ? (
                <Pressable
                  style={styles.amazonBar}
                  onPress={() => amazonUrl && Linking.openURL(amazonUrl)}
                >
                  <View style={styles.amazonBarLeft}>
                    <AppIcon name="pricetag-outline" size={14} color={COLORS.subtitle} />
                    <Text style={styles.amazonBarText}>
                      Novo na Amazon: R$ {Number(amazonPrice).toFixed(2).replace('.', ',')}
                    </Text>
                  </View>
                  <Text style={styles.amazonCheckLink}>Conferir</Text>
                </Pressable>
              ) : null}
            </View>
          )}

          {loadingAmazonPrice && !amazonPrice ? (
            <View style={styles.loadingAmazonRow}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.loadingAmazonText}>Consultando preço de referência...</Text>
            </View>
          ) : null}
        </PaperCard>

        {/* Ficha técnica compacta (aproveita largura total e suporta múltiplos gêneros) */}
        <PaperCard variant="default" padding={SPACING.md} style={styles.metaListCard}>
          <View style={styles.metaRow}>
            <View style={[styles.metaIconBox, { backgroundColor: COLORS.secondaryLight }]}>
              <AppIcon name="bookmarks-outline" size={18} color={COLORS.secondary} />
            </View>
            <View style={styles.metaRowBody}>
              <Text style={styles.metaLabel}>
                {genreList.length > 1 ? 'Gêneros' : 'Gênero'}
              </Text>
              <View style={styles.genrePillsRow}>
                {genreList.map((g) => (
                  <View key={g} style={styles.genrePill}>
                    <Text style={styles.genrePillText}>{g}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {sellerLocation ? (
            <>
              <View style={styles.metaDivider} />
              <View style={styles.metaRow}>
                <View style={styles.metaIconBox}>
                  <AppIcon name="location-outline" size={18} color={COLORS.primary} />
                </View>
                <View style={styles.metaRowBody}>
                  <Text style={styles.metaLabel}>Região do anunciante</Text>
                  <Text style={styles.metaValue}>{sellerLocation}</Text>
                </View>
              </View>
            </>
          ) : null}

          {bookIsbn ? (
            <>
              <View style={styles.metaDivider} />
              <View style={styles.metaRow}>
                <View style={[styles.metaIconBox, { backgroundColor: COLORS.surfaceMuted }]}>
                  <AppIcon name="barcode-outline" size={18} color={COLORS.subtitle} />
                </View>
                <View style={styles.metaRowBody}>
                  <Text style={styles.metaLabel}>ISBN</Text>
                  <Text style={[styles.metaValue, { fontVariant: ['tabular-nums'] }]}>
                    {bookIsbn}
                  </Text>
                </View>
              </View>
            </>
          ) : null}
        </PaperCard>

        {/* Descrição do anúncio */}
        <PaperCard variant="default" padding={SPACING.lg} style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Descrição do anúncio</Text>
          <Text style={styles.description}>
            {listing.observations ||
              listing.description ||
              'Nenhuma observação adicional fornecida pelo anunciante.'}
          </Text>
        </PaperCard>

        {/* Card do Anunciante */}
        <PaperCard variant="tintBlue" padding={SPACING.md} style={styles.sellerCard}>
          <View style={styles.sellerAvatar}>
            <Text style={styles.sellerInitial}>{sellerInitial}</Text>
          </View>
          <View style={styles.sellerInfo}>
            <Text style={styles.sellerName}>{seller?.full_name || 'Leitor(a) GiraLivro'}</Text>
            <View style={styles.sellerSubRow}>
              <AppIcon
                name={seller?.whatsapp ? 'logo-whatsapp' : 'shield-checkmark-outline'}
                size={13}
                color={seller?.whatsapp ? COLORS.secondary : COLORS.primary}
              />
              <Text style={styles.sellerSubtitle}>
                {seller?.whatsapp ? `WhatsApp: ${seller.whatsapp}` : 'Membro da comunidade'}
              </Text>
            </View>
          </View>
        </PaperCard>
      </ScrollView>

      {/* Barra Inferior Fixa com Chat */}
      {!isOwner && isAvailable ? (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <AppButton
            title="Conversar no chat"
            icon="chatbubble-ellipses-outline"
            onPress={handleStartChat}
            loading={startingChat}
          />
        </View>
      ) : null}

      {/* Modal Visualizador de Fotos em Tela Cheia */}
      <Modal
        visible={modalVisible}
        transparent={false}
        animationType="fade"
        statusBarTranslucent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modalBackdrop} edges={['top', 'bottom', 'left', 'right']}>
          <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={true} />

          <View style={styles.modalHeader}>
            <Pressable
              style={styles.modalActionBtn}
              onPress={() => setModalVisible(false)}
              accessibilityLabel="Fechar visualização"
            >
              <AppIcon name="close" size={24} color={COLORS.white} />
            </Pressable>

            <Text style={styles.modalPageIndicator}>
              {`${fullscreenIndex + 1} de ${images.length}`}
            </Text>

            <View style={{ width: 44 }} />
          </View>

          <View style={{ flex: 1, position: 'relative', justifyContent: 'center', alignItems: 'center' }}>
            {images[fullscreenIndex] ? (
              <Image
                key={`full-img-${fullscreenIndex}`}
                source={{ uri: images[fullscreenIndex] }}
                style={styles.fullscreenImage}
                resizeMode="contain"
              />
            ) : null}

            {images.length > 1 ? (
              <>
                <Pressable
                  onPress={() => goToFullscreenSlide(fullscreenIndex - 1)}
                  disabled={fullscreenIndex === 0}
                  style={[
                    styles.modalArrowBtn,
                    styles.arrowLeft,
                    fullscreenIndex === 0 && { opacity: 0.3 },
                  ]}
                  accessibilityLabel="Foto anterior"
                >
                  <AppIcon name="chevron-back" size={24} color={COLORS.white} />
                </Pressable>
                <Pressable
                  onPress={() => goToFullscreenSlide(fullscreenIndex + 1)}
                  disabled={fullscreenIndex === images.length - 1}
                  style={[
                    styles.modalArrowBtn,
                    styles.arrowRight,
                    fullscreenIndex === images.length - 1 && { opacity: 0.3 },
                  ]}
                  accessibilityLabel="Próxima foto"
                >
                  <AppIcon name="chevron-forward" size={24} color={COLORS.white} />
                </Pressable>
              </>
            ) : null}
          </View>

          <View style={styles.modalFooter}>
            <Text style={styles.modalFooterText}>
              Use as setas para ver todas as fotos do exemplar
            </Text>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 24,
    gap: 12,
  },
  errorText: {
    fontFamily: FONTS.title,
    fontSize: 16,
    color: COLORS.subtitle,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  topActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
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
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 120,
    paddingTop: 4,
    gap: SPACING.sm,
  },
  galleryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    alignItems: 'center',
    paddingTop: 22,
    paddingBottom: 16,
    ...SHADOWS.paper,
  },
  galleryStage: {
    width: '100%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 56,
  },
  framedCover: {
    width: 196,
    height: 270,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  arrowBtn: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.paper,
  },
  arrowLeft: {
    left: 12,
  },
  arrowRight: {
    right: 12,
  },
  arrowDisabled: {
    opacity: 0.4,
  },
  modalArrowBtn: {
    position: 'absolute',
    top: '46%',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCoverBox: {
    width: 190,
    height: 266,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagination: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.borderStrong,
  },
  dotActive: {
    width: 20,
    backgroundColor: COLORS.primary,
  },
  zoomHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  zoomHintText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.subtitle,
  },
  sectionCard: {
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 23,
    lineHeight: 29,
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  author: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    marginBottom: 8,
  },
  offerBox: {
    backgroundColor: COLORS.surfaceTintGreen,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: '#CBE7D3',
    padding: 14,
    marginTop: 6,
    gap: 12,
  },
  offerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  oldPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  strikethroughPrice: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.subtitle,
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
  discountBadge: {
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  discountText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.danger,
    fontVariant: ['tabular-nums'],
  },
  mainPriceHighlight: {
    fontFamily: FONTS.bold,
    fontSize: 28,
    color: COLORS.secondary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  savingsBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBE7D3',
  },
  savingsLabel: {
    fontFamily: FONTS.bold,
    fontSize: 9,
    color: COLORS.secondary,
    letterSpacing: 0.4,
  },
  savingsValue: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.secondary,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  amazonBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amazonBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  amazonBarText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.subtitle,
  },
  amazonCheckLink: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.primary,
  },
  simplePriceWrap: {
    gap: 10,
    marginTop: 4,
  },
  simplePriceText: {
    fontFamily: FONTS.bold,
    fontSize: 24,
    color: COLORS.secondary,
    fontVariant: ['tabular-nums'],
  },
  loadingAmazonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  loadingAmazonText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.subtitle,
  },
  metaListCard: {
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaRowBody: {
    flex: 1,
    gap: 4,
  },
  metaDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  metaIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.muted,
  },
  metaValue: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    color: COLORS.text,
  },
  genrePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genrePill: {
    backgroundColor: COLORS.surfaceTintGreen,
    borderWidth: 1,
    borderColor: '#CBE7D3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  genrePillText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.secondary,
  },
  sectionTitle: {
    fontFamily: FONTS.title,
    fontSize: 16,
    color: COLORS.text,
  },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.subtitle,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  sellerAvatar: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerInitial: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.white,
  },
  sellerInfo: {
    flex: 1,
  },
  sellerName: {
    fontFamily: FONTS.title,
    fontSize: 15,
    color: COLORS.text,
  },
  sellerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  sellerSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.floatingBar,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: '#000000',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalPageIndicator: {
    color: COLORS.white,
    fontFamily: FONTS.semibold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  fullscreenSlide: {
    width: screenWidth,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenImage: {
    width: screenWidth,
    height: '100%',
  },
  modalFooter: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalFooterText: {
    color: 'rgba(255,255,255,0.7)',
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  pressedSoft: {
    opacity: 0.85,
  },
});
