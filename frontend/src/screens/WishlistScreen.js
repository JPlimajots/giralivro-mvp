import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Modal,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import {
  AppIcon,
  PaperCard,
  AppInput,
  AppButton,
  BottomTabBar,
  EmptyState,
} from '../components/ui';

export default function WishlistScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  const [bookTitle, setBookTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('wishlist')
        .select('*, books(*)')
        .eq('user_id', user.id);

      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.log('Erro ao carregar wishlist:', err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = async () => {
    if (!bookTitle.trim()) {
      Alert.alert('Atenção', 'Informe o título do livro desejado.');
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado.');

      let bookId = null;
      const { data: existingBook } = await supabase
        .from('books')
        .select('id')
        .eq('title', bookTitle.trim())
        .maybeSingle();

      if (existingBook) {
        bookId = existingBook.id;
      } else {
        const { data: newBook, error: bErr } = await supabase
          .from('books')
          .insert({
            title: bookTitle.trim(),
            author: author.trim() || 'Autor não informado',
          })
          .select()
          .single();

        if (bErr) throw bErr;
        bookId = newBook.id;
      }

      const { error: wErr } = await supabase.from('wishlist').upsert({
        user_id: user.id,
        book_id: bookId,
      });

      if (wErr) throw wErr;

      setModalVisible(false);
      setBookTitle('');
      setAuthor('');
      fetchWishlist();
    } catch (err) {
      console.log('Error adding to wishlist:', err);
      Alert.alert('Erro', 'Não foi possível adicionar o item à lista de desejos.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async (bookId) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', user.id)
        .eq('book_id', bookId);

      if (error) throw error;
      fetchWishlist();
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível remover o item.');
    }
  };

  const renderItem = ({ item }) => {
    const book = item.books || {};
    return (
      <PaperCard variant="default" padding={14} style={styles.card}>
        <View style={styles.cardRow}>
          <View style={styles.iconContainer}>
            <AppIcon name="bookmark-outline" size={21} color={COLORS.primary} />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {book.title || 'Sem título'}
            </Text>
            {book.author ? (
              <Text style={styles.itemSubtitle} numberOfLines={1}>
                {book.author}
              </Text>
            ) : null}
            <Text style={styles.statusHint}>Aguardando exemplar na região</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.7 }]}
            onPress={() => handleDeleteItem(item.book_id)}
            accessibilityLabel={`Remover ${book.title || 'livro'} da wishlist`}
          >
            <AppIcon name="trash-outline" size={19} color={COLORS.danger} />
          </Pressable>
        </View>
      </PaperCard>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Wishlist</Text>
          <Text style={styles.headerSub}>Livros que você está procurando</Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.addBtnHeader, pressed && { opacity: 0.85 }]}
          onPress={() => setModalVisible(true)}
          accessibilityLabel="Adicionar livro desejado"
        >
          <AppIcon name="add" size={22} color={COLORS.white} />
        </Pressable>
      </View>

      <View style={styles.bannerWrap}>
        <PaperCard variant="tintBlue" padding={14} style={styles.introBanner}>
          <View style={styles.bannerIconBox}>
            <AppIcon name="notifications-outline" size={19} color={COLORS.primary} />
          </View>
          <Text style={styles.introText}>
            Adicione títulos que você deseja encontrar. Avisaremos quando alguém na sua região anunciá-los.
          </Text>
        </PaperCard>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="heart-outline"
            title="Sua wishlist está vazia"
            description="Cadastre títulos que você gostaria de trocar, comprar ou receber por doação."
            actionLabel="Adicionar Livro Desejado"
            onAction={() => setModalVisible(true)}
          />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.book_id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <BottomTabBar navigation={navigation} activeTab="Wishlist" />

      {/* Modal Bottom Sheet: Novo Desejo */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setModalVisible(false)} />
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.dragHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Desejo de Leitura</Text>
              <Pressable
                onPress={() => setModalVisible(false)}
                hitSlop={10}
                accessibilityLabel="Fechar modal"
              >
                <AppIcon name="close" size={22} color={COLORS.subtitle} />
              </Pressable>
            </View>

            <AppInput
              label="Título do Livro *"
              placeholder="Ex: O Senhor dos Anéis"
              value={bookTitle}
              onChangeText={setBookTitle}
            />

            <AppInput
              label="Autor (Opcional)"
              placeholder="Ex: J.R.R. Tolkien"
              value={author}
              onChangeText={setAuthor}
            />

            <AppButton
              title="Salvar na Wishlist"
              icon="heart-outline"
              onPress={handleAddItem}
              loading={submitting}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  headerTitle: {
    fontFamily: FONTS.display,
    fontSize: 24,
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
    marginTop: 2,
  },
  addBtnHeader: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.paper,
  },
  bannerWrap: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  introBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.primary,
    lineHeight: 19,
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyWrap: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: 112,
    gap: 10,
  },
  card: {},
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardInfo: { flex: 1, paddingRight: 8 },
  itemTitle: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text },
  itemSubtitle: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.subtitle, marginTop: 2 },
  statusHint: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.primary, marginTop: 5 },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.text,
  },
});
