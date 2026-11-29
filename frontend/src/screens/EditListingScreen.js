import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, SPACING } from '../constants/theme';
import {
  AppHeader,
  AppIcon,
  PaperCard,
  AppInput,
  AppButton,
  Chip,
} from '../components/ui';

const CATEGORIES = [
  'Fantasia', 'Ficção Histórica', 'Terror', 'Humor', 'Literatura',
  'Magia', 'Mistério e Detetive', 'Teatro', 'Poesia',
  'Romance', 'Ficção Científica', 'Contos', 'Suspense',
  'Jovem Adulto', 'Outros',
];

export default function EditListingScreen({ navigation, route }) {
  const { listing } = route.params || {};

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('');

  const [isTrade, setIsTrade] = useState(false);
  const [isSale, setIsSale] = useState(false);
  const [isDonation, setIsDonation] = useState(false);
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState('Excelente');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (listing) {
      const book = listing.books || {};
      setTitle(book.title || '');
      setAuthor(book.author || '');
      setGenre(book.genre || '');
      setDescription(listing.observations || '');

      const tt = listing.transaction_type || '';
      setIsTrade(tt.includes('TROCA'));
      setIsSale(tt.includes('VENDA'));
      setIsDonation(tt.includes('DOACAO') || tt.includes('DOAÇÃO'));

      if (listing.price) setPrice(listing.price.toString());

      const conditionMapReverse = {
        NOVO: 'Novo',
        EXCELENTE: 'Excelente',
        COM_MARCAS: 'Com marcas',
      };
      setCondition(conditionMapReverse[listing.condition] || 'Excelente');
    }
  }, [listing]);

  const handleUpdate = async () => {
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

    const conditionMap = {
      Novo: 'NOVO',
      Excelente: 'EXCELENTE',
      'Com marcas': 'COM_MARCAS',
    };
    const dbCondition = conditionMap[condition];

    setUpdating(true);
    try {
      if (listing.book_id) {
        const { error: bookErr } = await supabase
          .from('books')
          .update({
            title: title.trim(),
            author: author.trim(),
            genre: genre,
          })
          .eq('id', listing.book_id);
        if (bookErr) throw bookErr;
      }

      const { error: listingErr } = await supabase
        .from('listings')
        .update({
          transaction_type: dbModality,
          condition: dbCondition,
          price: isSale && price ? parseFloat(price) : null,
          observations: description,
        })
        .eq('id', listing.id);
      if (listingErr) throw listingErr;

      Alert.alert('Sucesso', 'Anúncio atualizado!');
      navigation.goBack();
    } catch (err) {
      console.log('Update error:', err);
      Alert.alert('Erro ao Atualizar', 'Não foi possível salvar as alterações.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader title="Editar anúncio" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <PaperCard variant="default" padding={SPACING.md}>
            <Text style={styles.sectionHeader}>Dados da obra</Text>
            <AppInput label="Título da obra *" value={title} onChangeText={setTitle} />
            <AppInput
              label="Autor(a) *"
              value={author}
              onChangeText={setAuthor}
              containerStyle={{ marginBottom: 0 }}
            />
          </PaperCard>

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
              <View style={styles.priceWrap}>
                <AppInput
                  label="Preço de venda (R$)"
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

          <PaperCard variant="default" padding={SPACING.md}>
            <Text style={styles.sectionHeader}>Estado de conservação</Text>
            <View style={styles.chipsWrap}>
              {['Novo', 'Excelente', 'Com marcas'].map((c) => (
                <Chip
                  key={c}
                  label={c}
                  selected={condition === c}
                  onPress={() => setCondition(c)}
                />
              ))}
            </View>
          </PaperCard>

          <AppButton
            title="Salvar alterações"
            icon="checkmark-outline"
            onPress={handleUpdate}
            loading={updating}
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
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  switchLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  switchLabel: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.text },
  priceWrap: {
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
});
