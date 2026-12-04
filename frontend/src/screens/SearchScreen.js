import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../services/supabase';
import { formatTransactionType, transactionTypesForFilter, formatCondition } from '../constants/listing';
import { sameGenre } from '../constants/genres';
import { getAddressFromCep } from '../services/cep';
import FilterBottomSheet from './FilterBottomSheet';

export default function SearchScreen({ navigation }) {
  const [queryText, setQueryText] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationTagText, setLocationTagText] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState({
    genre: 'todos',
    modality: 'todas',
    maxDistance: 10,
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
            if (addr?.formatted) {
              setLocationTagText(`📍 ${addr.formatted}`);
            } else {
              setLocationTagText(`📍 CEP ${zip}`);
            }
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

      // transaction_type é enum no banco: ilike não funciona, então filtramos pelos valores exatos
      const modalityTypes = transactionTypesForFilter(appliedFilters.modality);
      if (modalityTypes) {
        query = query.in('transaction_type', modalityTypes);
      }

      const { data, error } = await query;
      if (error) throw error;

      let filtered = data || [];

      // Gênero fica em books.genre: filtra no app depois de buscar
      if (appliedFilters.genre && appliedFilters.genre !== 'todos') {
        filtered = filtered.filter(item => sameGenre(item.books?.genre, appliedFilters.genre));
      }

      if (queryText.trim()) {
        const term = queryText.trim().toLowerCase();
        filtered = filtered.filter(item => {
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

  return (
    <SafeAreaView style={styles.container}>
      {/* Header com Busca e Filtros */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()} 
          style={styles.backBtn}
          accessibilityLabel="Voltar para a tela anterior"
          accessibilityRole="button"
        >
          <Feather name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.searchInputContainer}>
          <Feather name="search" size={18} color="#757575" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por obra, autor, ISBN..."
            placeholderTextColor="#757575"
            value={queryText}
            onChangeText={setQueryText}
            onSubmitEditing={performSearch}
            accessibilityLabel="Campo de busca de livros"
          />
        </View>

        <TouchableOpacity 
          style={styles.filterBtn} 
          onPress={() => setFilterModalVisible(true)}
          accessibilityLabel="Filtrar resultados de busca"
          accessibilityRole="button"
        >
          <Feather name="sliders" size={20} color="#1565C0" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.resultsInfoRow}>
          <Text style={styles.resultsCountText}>
            {results.length} resultado(s) encontrado(s)
          </Text>
          <TouchableOpacity 
            onPress={() => navigation.navigate('Profile')}
            accessibilityLabel="Alterar localização ou CEP no perfil"
            accessibilityRole="button"
          >
            {locationTagText ? (
              <Text style={styles.locationTag}>{locationTagText}</Text>
            ) : (
              <Text style={[styles.locationTag, { color: '#616161', fontStyle: 'italic' }]}>
                📍 CEP não cadastrado — toque para adicionar
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#1E88E5" style={{ marginVertical: 32 }} />
        ) : (
          <View style={styles.resultsList}>
            {results.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.bookCard}
                onPress={() => navigation.navigate('BookDetails', { book: { ...item.books, ...item } })}
                activeOpacity={0.8}
              >
                {item.books?.cover_image_url ? (
                  <Image source={{ uri: item.books?.cover_image_url ? item.books.cover_image_url.split(',')[0] : '' }} style={styles.bookCover} resizeMode="cover" />
                ) : (
                  <View style={[styles.bookCover, { backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center' }]}>
                    <Feather name="book" size={28} color="#1E88E5" />
                  </View>
                )}

                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle} numberOfLines={1}>{item.books?.title || 'Sem título'}</Text>
                  <Text style={styles.bookAuthor}>{item.books?.author || ''}</Text>
                  <Text style={styles.bookLoc}>Disponível na sua região</Text>

                  <View style={styles.badgeRow}>
                    <View style={styles.modalityBadge}>
                      <Text style={styles.modalityText}>
                        {formatTransactionType(item.transaction_type)} {item.price ? `R$ ${Number(item.price).toFixed(2)}` : ''}
                      </Text>
                    </View>
                    {item.condition ? (
                      <View style={styles.conditionBadge}>
                        <Text style={styles.conditionText}>{formatCondition(item.condition)}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            ))}

            {results.length === 0 && (
              <Text style={styles.emptyText}>Nenhum livro encontrado para essa busca.</Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Modal BottomSheet de Filtros */}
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
    backgroundColor: '#F5F5F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    gap: 10,
  },
  backBtn: {
    padding: 10,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#212121',
  },
  filterBtn: {
    padding: 10,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 16,
  },
  resultsInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 8,
  },
  resultsCountText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#666',
  },
  locationTag: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#1E88E5',
  },
  resultsList: {
    gap: 12,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  bookCover: {
    width: 65,
    height: 90,
    borderRadius: 6,
    marginRight: 12,
  },
  bookInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  bookTitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    color: '#333',
  },
  bookAuthor: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  bookLoc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#9E9E9E',
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modalityBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  modalityText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#1E88E5',
  },
  conditionBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  conditionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: '#43A047',
  },
  emptyText: {
    textAlign: 'center',
    fontFamily: 'Inter_400Regular',
    color: '#9E9E9E',
    marginVertical: 24,
  },
});
