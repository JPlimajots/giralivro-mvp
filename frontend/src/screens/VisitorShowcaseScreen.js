import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { supabase } from "../services/supabase";
import { MAIN_GENRES, OTHER_GENRES } from "../constants/genres";
import { TRANSACTION_TYPE } from "../constants/listing";
import GenrePickerModal from "../components/GenrePickerModal";

const PLACEHOLDER_COVER = 'https://covers.openlibrary.org/b/id/153253-M.jpg';

// Texto do selo a partir dos anúncios ativos daquele livro
function availabilityText(activeListings) {
  if (!activeListings.length) return 'No catálogo';
  const types = new Set(activeListings.map((l) => l.transaction_type));
  const parts = [];
  if (types.has(TRANSACTION_TYPE.TROCA) || types.has(TRANSACTION_TYPE.VENDA_TROCA)) parts.push('troca');
  if (types.has(TRANSACTION_TYPE.VENDA) || types.has(TRANSACTION_TYPE.VENDA_TROCA)) parts.push('venda');
  if (types.has(TRANSACTION_TYPE.DOACAO)) parts.push('doação');
  const count = activeListings.length;
  return `Disponível para ${parts.join(', ')} • ${count} ${count === 1 ? 'anúncio' : 'anúncios'}`;
}

export default function VisitorShowcaseScreen({ route, navigation }) {
    const { selectedObjectives = [] } = route.params || {};

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedGenres, setSelectedGenres] = useState([]);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [selectedBooks, setSelectedBooks] = useState([]);
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);

    // Catálogo real (tabela books), filtrado pelos gêneros escolhidos.
    // Livros com anúncio ativo aparecem primeiro: são os que a pessoa pode conseguir de fato.
    useEffect(() => {
      let active = true;
      const fetchCatalog = async () => {
        setLoading(true);
        try {
          let query = supabase
            .from('books')
            .select('id, title, author, genre, cover_image_url, listings(status, transaction_type)')
            .limit(80);
          if (selectedGenres.length) query = query.in('genre', selectedGenres);
          const { data, error } = await query;
          if (error) throw error;

          const formatted = (data || []).map((book) => {
            const activeListings = (book.listings || []).filter((l) => l.status === 'ATIVO');
            return {
              id: book.id,
              title: book.title,
              author: book.author,
              genre: book.genre,
              cover: book.cover_image_url ? book.cover_image_url.split(',')[0] : PLACEHOLDER_COVER,
              activeCount: activeListings.length,
              status: availabilityText(activeListings),
            };
          });
          formatted.sort((a, b) => b.activeCount - a.activeCount || a.title.localeCompare(b.title));
          if (active) setBooks(formatted);
        } catch (err) {
          console.log('Erro ao carregar catálogo:', err);
          if (active) setBooks([]);
        } finally {
          if (active) setLoading(false);
        }
      };
      fetchCatalog();
      return () => {
        active = false;
      };
    }, [selectedGenres]);

    const visibleBooks = useMemo(() => {
      const term = searchQuery.trim().toLowerCase();
      if (!term) return books;
      return books.filter(
        (b) => b.title.toLowerCase().includes(term) || (b.author || '').toLowerCase().includes(term)
      );
    }, [books, searchQuery]);

    const toggleGenre = (genre) =>
      setSelectedGenres((cur) => (cur.includes(genre) ? cur.filter((g) => g !== genre) : [...cur, genre]));

    const toggleBook = (id) => {
        if (selectedBooks.includes(id)) {
            setSelectedBooks(selectedBooks.filter(bookId => bookId !== id));
        } else {
            setSelectedBooks([...selectedBooks, id]);
        }
    };

    const selectedOtherGenres = selectedGenres.filter((g) => !MAIN_GENRES.includes(g));
    const chipGenres = [...MAIN_GENRES, ...selectedOtherGenres];
    const isButtonEnabled = selectedBooks.length > 0 || selectedGenres.length > 0;

    return (
    <SafeAreaView style={styles.container}>
      {/* Header com Voltar e Progresso */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.progressContainer}>
          <View style={styles.progressInactiveDot} />
          <View style={styles.progressActiveDash} />
          <View style={styles.progressInactiveDot} />
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.overline}>VITRINE DO VISITANTE</Text>
        <Text style={styles.title}>Do que você gosta de ler?</Text>
        <Text style={styles.subtitle}>
          Escolha um ou mais gêneros e marque os livros que despertam seu interesse. Eles vão para a sua lista de desejos.
        </Text>

        {/* Gêneros em destaque + lista completa */}
        <View style={styles.genreWrap}>
          {chipGenres.map((genre) => {
            const isSelected = selectedGenres.includes(genre);
            return (
              <TouchableOpacity
                key={genre}
                style={[styles.chip, styles.genreChip, isSelected && styles.chipSelected]}
                onPress={() => toggleGenre(genre)}
                activeOpacity={0.7}
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{genre}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={[styles.chip, styles.genreChip, styles.moreChip]}
            onPress={() => setPickerVisible(true)}
            accessibilityLabel="Ver mais gêneros"
          >
            <Feather name="plus" size={14} color="#1E88E5" />
            <Text style={styles.moreChipText}>
              {selectedOtherGenres.length ? `Mais gêneros (${selectedOtherGenres.length})` : 'Mais gêneros'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Barra de Busca */}
        <View style={styles.searchContainer}>
          <Feather name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar pelo título ou autor"
            placeholderTextColor="#9E9E9E"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <Text style={styles.sectionLabel}>
          {selectedGenres.length ? 'Recomendados para os gêneros escolhidos' : 'Livros em destaque'}
        </Text>

        {/* Lista de Livros */}
        <View style={styles.listContainer}>
          {loading ? (
            <ActivityIndicator size="large" color="#1E88E5" style={{ marginTop: 24 }} />
          ) : visibleBooks.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum livro encontrado para esse filtro.</Text>
          ) : (
            visibleBooks.map((book) => {
              const isSelected = selectedBooks.includes(book.id);
              return (
                <View key={book.id} style={styles.bookCard}>
                  <Image source={{ uri: book.cover }} style={styles.bookCover} resizeMode="cover" />

                  <View style={styles.bookInfo}>
                    <Text style={styles.bookTitle} numberOfLines={2}>{book.title}</Text>
                    <Text style={styles.bookAuthor}>{`${book.author} • ${book.genre || 'Outros'}`}</Text>

                    <View style={[styles.statusBadge, !book.activeCount && styles.statusBadgeMuted]}>
                      <Text style={[styles.statusText, !book.activeCount && styles.statusTextMuted]}>{book.status}</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.actionButton, isSelected && styles.actionButtonSelected]}
                    onPress={() => toggleBook(book.id)}
                    activeOpacity={0.8}
                    accessibilityLabel={isSelected ? `Remover ${book.title} dos interesses` : `Adicionar ${book.title} aos interesses`}
                  >
                    {isSelected ? (
                      <MaterialCommunityIcons name="check" size={20} color="#FFF" />
                    ) : (
                      <MaterialCommunityIcons name="plus" size={20} color="#FFF" />
                    )}
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Footer Fixo */}
      <View style={styles.footer}>
        <View style={styles.selectionInfo}>
          <Text style={styles.selectionText}>Livros de interesse</Text>
          <View style={[styles.counterBadge, selectedBooks.length > 0 && styles.counterBadgeActive]}>
            <Text style={[styles.counterText, selectedBooks.length > 0 && styles.counterTextActive]}>
              {selectedBooks.length}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, isButtonEnabled ? styles.buttonEnabled : styles.buttonDisabled]}
          disabled={!isButtonEnabled}
          onPress={() => navigation.navigate('LocationInterest', { selectedObjectives, selectedBooks, selectedGenres })}
        >
          <Text style={[styles.buttonText, isButtonEnabled ? styles.buttonTextEnabled : styles.buttonTextDisabled]}>
            Continuar
          </Text>
        </TouchableOpacity>
      </View>

      <GenrePickerModal
        visible={pickerVisible}
        genres={OTHER_GENRES}
        selected={selectedOtherGenres}
        onClose={() => setPickerVisible(false)}
        onApply={(others) => {
          setSelectedGenres((cur) => [...cur.filter((g) => MAIN_GENRES.includes(g)), ...others]);
          setPickerVisible(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  genreWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  genreChip: {
    marginBottom: 8,
  },
  moreChip: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderColor: '#1E88E5',
    borderStyle: 'dashed',
  },
  moreChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#1E88E5',
    marginLeft: 4,
  },
  sectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#828282',
    paddingHorizontal: 24,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#828282',
    textAlign: 'center',
    marginTop: 24,
  },
  statusBadgeMuted: {
    backgroundColor: '#F2F2F2',
  },
  statusTextMuted: {
    color: '#757575',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F5F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
  },
  backButton: {
    padding: 4,
    marginLeft: -4,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressActiveDash: {
    width: 24,
    height: 4,
    backgroundColor: '#1E88E5',
    borderRadius: 2,
    marginHorizontal: 4,
  },
  progressInactiveDot: {
    width: 6,
    height: 4,
    backgroundColor: '#D6D6D6',
    borderRadius: 2,
    marginHorizontal: 2,
  },
  content: {
    flex: 1,
  },
  overline: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#828282',
    letterSpacing: 1,
    paddingHorizontal: 24,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 20,
    color: '#333333',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#4F4F4F',
    lineHeight: 20,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    marginHorizontal: 24,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#333',
  },
  chipsContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  chipsScrollContent: {
    paddingRight: 24,
  },
  chip: {
    backgroundColor: '#F5F5F6',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: '#005BB5',
    borderColor: '#005BB5',
  },
  chipText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#333333',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Inter_600SemiBold',
  },
  listContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  bookCover: {
    width: 60,
    height: 80,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  bookTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#333333',
    marginBottom: 2,
  },
  bookAuthor: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#666666',
    marginBottom: 8,
  },
  statusBadge: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#2E7D32',
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  actionButtonSelected: {
    backgroundColor: '#43A047',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  selectionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectionText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#333333',
  },
  counterBadge: {
    backgroundColor: '#E0E0E0',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterBadgeActive: {
    backgroundColor: '#1E88E5',
  },
  counterText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#757575',
  },
  counterTextActive: {
    color: '#FFFFFF',
  },
  primaryButton: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonEnabled: {
    backgroundColor: '#1E88E5',
  },
  buttonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  buttonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  buttonTextEnabled: {
    color: '#FFFFFF',
  },
  buttonTextDisabled: {
    color: '#9E9E9E',
  },
});
