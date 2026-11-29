import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SPACING } from '../constants/theme';
import {
  AppHeader,
  AppIcon,
  PaperCard,
  AppInput,
  AppButton,
  Chip,
  StatusBadge,
} from '../components/ui';

const CATEGORIES = [
  'Fantasia', 'Ficção Histórica', 'Terror', 'Humor', 'Literatura',
  'Magia', 'Mistério e Detetive', 'Teatro', 'Poesia',
  'Romance', 'Ficção Científica', 'Contos', 'Suspense',
  'Jovem Adulto', 'Outros',
];

export default function AddListingDetailsScreen({ navigation, route }) {
  const {
    coverUrl = 'https://covers.openlibrary.org/b/id/153253-M.jpg',
    fotosUrls = [],
    suggestedCondition: initialSuggestedCondition,
    aiJustification: initialAiJustification,
  } = route.params || {};

  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('');
  const [searchingIsbn, setSearchingIsbn] = useState(false);

  const [isTrade, setIsTrade] = useState(true);
  const [isSale, setIsSale] = useState(false);
  const [isDonation, setIsDonation] = useState(false);
  const [price, setPrice] = useState('');

  const [amazonPrice, setAmazonPrice] = useState(null);
  const [amazonUrl, setAmazonUrl] = useState('');
  const [loadingAmazonPrice, setLoadingAmazonPrice] = useState(false);

  const [analyzingAi, setAnalyzingAi] = useState(
    fotosUrls && fotosUrls.length > 0 && !initialSuggestedCondition
  );
  const [condition, setCondition] = useState(initialSuggestedCondition || null);
  const [conditionOrigin, setConditionOrigin] = useState(initialSuggestedCondition ? 'IA' : 'MANUAL');
  const [aiJustification, setAiJustification] = useState(initialAiJustification || '');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!fotosUrls || fotosUrls.length === 0 || initialSuggestedCondition) {
      if (!initialSuggestedCondition && !condition) {
        setCondition('Excelente');
      }
      return;
    }

    let isMounted = true;

    const evaluateAsync = async () => {
      try {
        const slots = ['capa', 'lombada', 'contracapa'];
        const fotosUrlsPayload = fotosUrls.map((url, idx) => ({
          slot: slots[idx] || 'capa',
          url: url,
        }));

        const vercelVisionUrl = process.env.EXPO_PUBLIC_VISION_API_URL;
        const apiKey = process.env.EXPO_PUBLIC_VISION_API_KEY || process.env.EXPO_PUBLIC_API_KEY;
        if (!vercelVisionUrl) return;

        const response = await fetch(vercelVisionUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({ fotos: fotosUrlsPayload }),
        });

        const rawText = await response.text();
        if (!response.ok) throw new Error(`Vercel ${response.status}: ${rawText}`);
        const aiData = JSON.parse(rawText);

        if (isMounted && aiData) {
          if (aiData?.condicao) {
            setCondition(aiData.condicao);
            setConditionOrigin('IA');
            setAiJustification(aiData.justificativa || '');
          } else {
            setCondition('Péssimo');
            setConditionOrigin('IA');
            if (aiData?.justificativa) setAiJustification(aiData.justificativa);
          }
        }
      } catch (err) {
        console.log('[IA Background] Erro:', err?.message || err);
        if (isMounted) {
          setCondition('Bom');
          setAiJustification(
            `Não foi possível avaliar via IA (${err?.message || 'erro'}). Selecione a condição manualmente.`
          );
        }
      } finally {
        if (isMounted) setAnalyzingAi(false);
      }
    };

    evaluateAsync();
    return () => {
      isMounted = false;
    };
  }, [coverUrl]);

  const handleLookupIsbn = async () => {
    if (!isbn.trim()) {
      Alert.alert('Atenção', 'Digite o número do ISBN.');
      return;
    }

    setSearchingIsbn(true);
    try {
      const cleanIsbn = isbn.replace(/\D/g, '');
      const res = await fetch(`https://openlibrary.org/search.json?q=${cleanIsbn}`);
      const data = await res.json();

      if (data.docs && data.docs.length > 0) {
        const bookData = data.docs[0];
        const fetchedTitle = bookData.title || '';
        const fetchedAuthor = bookData.author_name ? bookData.author_name.join(', ') : '';

        setTitle(fetchedTitle);
        setAuthor(fetchedAuthor);

        let fetchedSubjects = bookData.subject || [];
        if (fetchedSubjects.length === 0 && bookData.key) {
          try {
            const workRes = await fetch(`https://openlibrary.org${bookData.key}.json`);
            const workData = await workRes.json();
            if (workData.subjects) fetchedSubjects = workData.subjects;
          } catch (e) {}
        }

        if (fetchedSubjects.length > 0) {
          const subStr = fetchedSubjects
            .map((s) => (typeof s === 'string' ? s : s.name || s.value || ''))
            .join(' ')
            .toLowerCase();

          const genreMappings = [
            { keys: ['science fiction', 'sci-fi', 'cyberpunk'], genre: 'Ficção Científica' },
            { keys: ['fantasy', 'magic'], genre: 'Fantasia' },
            { keys: ['historical fiction', 'history'], genre: 'Ficção Histórica' },
            { keys: ['horror'], genre: 'Terror' },
            { keys: ['humor', 'comedy'], genre: 'Humor' },
            { keys: ['mystery', 'detective'], genre: 'Mistério e Detetive' },
            { keys: ['plays', 'drama'], genre: 'Teatro' },
            { keys: ['poetry'], genre: 'Poesia' },
            { keys: ['romance', 'love'], genre: 'Romance' },
            { keys: ['short stories'], genre: 'Contos' },
            { keys: ['thriller', 'suspense'], genre: 'Suspense' },
            { keys: ['young adult', 'juvenile'], genre: 'Jovem Adulto' },
            { keys: ['literature', 'fiction'], genre: 'Literatura' },
          ];

          let bestMatch = 'Outros';
          let earliestIndex = Infinity;
          genreMappings.forEach((mapping) => {
            mapping.keys.forEach((keyword) => {
              const idx = subStr.indexOf(keyword);
              if (idx !== -1 && idx < earliestIndex) {
                earliestIndex = idx;
                bestMatch = mapping.genre;
              }
            });
          });
          setGenre(bestMatch);
        } else {
          setGenre('Outros');
        }

        fetchAmazonPrice(cleanIsbn);
        Alert.alert(
          'Obra Encontrada!',
          `Preenchemos automaticamente: "${fetchedTitle}" por ${fetchedAuthor}`
        );
      } else {
        Alert.alert(
          'ISBN não encontrado',
          'Não encontramos este ISBN na base pública. Preencha o título e autor manualmente.'
        );
      }
    } catch (err) {
      Alert.alert(
        'Erro de Conexão',
        'Não foi possível buscar os metadados do ISBN. Preencha manualmente.'
      );
    } finally {
      setSearchingIsbn(false);
    }
  };

  const fetchAmazonPrice = async (cleanIsbn) => {
    try {
      const visionEnv = process.env.EXPO_PUBLIC_VISION_API_URL;
      if (!visionEnv) return;

      setLoadingAmazonPrice(true);
      const vercelBase = visionEnv.replace(/\/api\/avaliar-condicao$/, '');
      const res = await fetch(`${vercelBase}/api/preco-amazon?isbn=${cleanIsbn}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.amazon_price) {
          setAmazonPrice(data.amazon_price);
          setAmazonUrl(data.amazon_url || `https://www.amazon.com.br/dp/${cleanIsbn}`);
          if (!price) {
            setPrice((data.amazon_price * 0.5).toFixed(2));
          }
        }
      }
    } catch (e) {
      console.log('[Vercel Amazon Price] Falha:', e?.message || e);
    } finally {
      setLoadingAmazonPrice(false);
    }
  };

  const handlePublish = async () => {
    if (!title.trim() || !author.trim()) {
      Alert.alert('Campos Obrigatórios', 'Preencha o título e autor do livro.');
      return;
    }
    if (!genre) {
      Alert.alert('Campos Obrigatórios', 'Selecione o gênero principal do livro.');
      return;
    }
    if (!isTrade && !isSale && !isDonation) {
      Alert.alert('Modalidade', 'Selecione ao menos uma modalidade (Troca, Venda ou Doação).');
      return;
    }

    let dbModality = 'TROCA';
    if (isDonation) dbModality = 'DOACAO';
    else if (isSale && isTrade) dbModality = 'VENDA OU TROCA';
    else if (isSale) dbModality = 'VENDA';
    else if (isTrade) dbModality = 'TROCA';

    setPublishing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado.');

      let bookId = null;
      if (isbn.trim()) {
        const { data: existingBook } = await supabase
          .from('books')
          .select('id')
          .eq('isbn', isbn.trim())
          .maybeSingle();
        if (existingBook) bookId = existingBook.id;
      }

      if (!bookId) {
        const { data: newBook, error: bookErr } = await supabase
          .from('books')
          .insert({
            isbn: isbn.trim() || null,
            title: title.trim(),
            author: author.trim(),
            cover_image_url: coverUrl,
            genre: genre,
            amazon_price: amazonPrice || null,
            amazon_url: amazonUrl || null,
          })
          .select()
          .single();

        if (bookErr) {
          const { data: fallbackBook, error: fallbackErr } = await supabase
            .from('books')
            .insert({
              isbn: isbn.trim() || null,
              title: title.trim(),
              author: author.trim(),
              cover_image_url: coverUrl,
              genre: genre,
            })
            .select()
            .single();
          if (fallbackErr) throw fallbackErr;
          bookId = fallbackBook.id;
        } else {
          bookId = newBook.id;
        }
      }

      const { error: listingErr } = await supabase.from('listings').insert({
        user_id: user.id,
        book_id: bookId,
        transaction_type: dbModality,
        condition: condition,
        condition_origin: conditionOrigin,
        condition_ai_justification: aiJustification || null,
        price: isSale && price ? parseFloat(price) : null,
        observations: description,
        status: 'ATIVO',
      });

      if (listingErr) throw listingErr;

      navigation.reset({
        index: 0,
        routes: [{ name: 'PublishSuccess' }],
      });
    } catch (err) {
      console.log('Publish error:', err);
      Alert.alert('Erro ao Publicar', err.message || 'Não foi possível salvar o anúncio.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader
        title="Configurar anúncio"
        subtitle="Passo 2 de 2"
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Busca por ISBN */}
          <PaperCard variant="default" padding={SPACING.md}>
            <Text style={styles.sectionHeader}>Identificação do livro</Text>
            <View style={styles.isbnRow}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="Buscar metadados por ISBN"
                  placeholder="Ex: 9780451524935"
                  icon="barcode-outline"
                  value={isbn}
                  onChangeText={setIsbn}
                  keyboardType="numeric"
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
              <AppButton
                title="Buscar"
                size="md"
                onPress={handleLookupIsbn}
                loading={searchingIsbn}
                style={styles.isbnBtn}
              />
            </View>

            <View style={{ marginTop: SPACING.md }}>
              <AppInput
                label="Título da obra *"
                placeholder="Ex: Dom Casmurro"
                value={title}
                onChangeText={setTitle}
              />
              <AppInput
                label="Autor(a) *"
                placeholder="Ex: Machado de Assis"
                value={author}
                onChangeText={setAuthor}
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
          </PaperCard>

          {/* Gênero Principal */}
          <PaperCard variant="default" padding={SPACING.md}>
            <Text style={styles.sectionHeader}>Gênero principal *</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  selected={genre === cat}
                  onPress={() => setGenre(cat)}
                />
              ))}
            </View>
          </PaperCard>

          {/* Modalidades */}
          <PaperCard variant="default" padding={SPACING.md}>
            <Text style={styles.sectionHeader}>Modalidades de negociação</Text>

            <View style={styles.switchRow}>
              <View style={styles.switchLabelWrap}>
                <AppIcon name="repeat-outline" size={18} color={COLORS.secondary} />
                <Text style={styles.switchLabel}>Disponível para troca</Text>
              </View>
              <Switch
                value={isTrade}
                onValueChange={setIsTrade}
                trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchLabelWrap}>
                <AppIcon name="pricetag-outline" size={18} color={COLORS.accent} />
                <Text style={styles.switchLabel}>Disponível para venda</Text>
              </View>
              <Switch
                value={isSale}
                onValueChange={setIsSale}
                trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
              />
            </View>

            {isSale ? (
              <View style={styles.priceSection}>
                {loadingAmazonPrice ? (
                  <View style={styles.amazonLoadingRow}>
                    <ActivityIndicator size="small" color={COLORS.accent} />
                    <Text style={styles.amazonLoadingText}>Consultando referência Amazon...</Text>
                  </View>
                ) : null}

                {amazonPrice ? (
                  <View style={styles.amazonRefCard}>
                    <View style={styles.amazonRefTop}>
                      <View style={styles.amazonRefTitleRow}>
                        <AppIcon name="pricetag-outline" size={14} color={COLORS.accent} />
                        <Text style={styles.amazonRefTitle}>
                          Novo na Amazon: R$ {amazonPrice.toFixed(2).replace('.', ',')}
                        </Text>
                      </View>
                      <StatusBadge label="Sugerido ~50%" tone="accent" />
                    </View>
                    <Text style={styles.amazonRefSub}>
                      Preço de referência do exemplar físico novo.
                    </Text>
                  </View>
                ) : null}

                <AppInput
                  label="Preço de venda (R$)"
                  placeholder="Ex: 25.00"
                  keyboardType="numeric"
                  value={price}
                  onChangeText={setPrice}
                  containerStyle={{ marginBottom: 4 }}
                />
              </View>
            ) : null}

            <View style={[styles.switchRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
              <View style={styles.switchLabelWrap}>
                <AppIcon name="gift-outline" size={18} color={COLORS.donation} />
                <Text style={styles.switchLabel}>Disponível para doação</Text>
              </View>
              <Switch
                value={isDonation}
                onValueChange={setIsDonation}
                trackColor={{ false: COLORS.borderStrong, true: COLORS.secondary }}
              />
            </View>
          </PaperCard>

          {/* Estado de Conservação + IA */}
          <PaperCard variant="default" padding={SPACING.md}>
            <View style={styles.conditionHeader}>
              <View style={styles.conditionTitleRow}>
                <Text style={[styles.sectionHeader, { marginBottom: 0 }]}>
                  Estado de conservação
                </Text>
                {analyzingAi ? (
                  <AppIcon name="lock-closed-outline" size={15} color={COLORS.accent} />
                ) : null}
              </View>

              {analyzingAi ? (
                <StatusBadge label="IA analisando..." tone="accent" />
              ) : conditionOrigin === 'IA' ? (
                <StatusBadge label="Sugerido por IA" tone="primary" icon="shield-checkmark-outline" />
              ) : null}
            </View>

            {analyzingAi ? (
              <View style={styles.aiInfoBoxAmber}>
                <ActivityIndicator size="small" color={COLORS.accent} />
                <Text style={styles.aiInfoTextAmber}>
                  Inspecionando as fotos em segundo plano. As opções serão liberadas ao concluir.
                </Text>
              </View>
            ) : aiJustification ? (
              <View style={styles.aiInfoBoxBlue}>
                <AppIcon name="information-circle-outline" size={18} color={COLORS.primary} />
                <Text style={styles.aiInfoTextBlue}>{aiJustification}</Text>
              </View>
            ) : null}

            <View style={[styles.chipsWrap, analyzingAi && { opacity: 0.55 }]}>
              {['Excelente', 'Bom', 'Ruim', 'Péssimo'].map((c) => (
                <Chip
                  key={c}
                  label={c}
                  selected={condition === c}
                  disabled={analyzingAi}
                  onPress={() => {
                    if (analyzingAi) return;
                    setCondition(c);
                    setConditionOrigin('MANUAL');
                  }}
                />
              ))}
            </View>
          </PaperCard>

          <AppButton
            title="Publicar anúncio"
            variant="secondary"
            icon="checkmark-circle-outline"
            onPress={handlePublish}
            loading={publishing}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: SPACING.md, paddingBottom: 44, paddingTop: SPACING.xs, gap: 14 },
  sectionHeader: {
    fontFamily: FONTS.title,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 12,
  },
  isbnRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  isbnBtn: {
    minHeight: 50,
    borderRadius: RADII.md,
    paddingHorizontal: 16,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  switchLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  switchLabel: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.text,
  },
  priceSection: {
    paddingTop: 12,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  amazonLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  amazonLoadingText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.accent,
  },
  amazonRefCard: {
    backgroundColor: COLORS.surfaceTintAmber,
    borderWidth: 1,
    borderColor: '#F5DFAA',
    borderRadius: RADII.md,
    padding: 12,
    marginBottom: 12,
  },
  amazonRefTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  amazonRefTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  amazonRefTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.accent,
    fontVariant: ['tabular-nums'],
  },
  amazonRefSub: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.subtitle,
    marginTop: 4,
  },
  conditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  conditionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiInfoBoxAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceTintAmber,
    borderWidth: 1,
    borderColor: '#F5DFAA',
    borderRadius: RADII.md,
    padding: 12,
    marginBottom: 12,
  },
  aiInfoTextAmber: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.accent,
    lineHeight: 18,
  },
  aiInfoBoxBlue: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.surfaceTintBlue,
    borderWidth: 1,
    borderColor: '#D6E4FA',
    borderRadius: RADII.md,
    padding: 12,
    marginBottom: 12,
  },
  aiInfoTextBlue: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.primary,
    lineHeight: 18,
  },
});
