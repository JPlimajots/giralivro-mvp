import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '../services/supabase';
import { fetchMyConversations } from '../services/chatService';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, BottomTabBar, EmptyState } from '../components/ui';

export default function ChatListScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const isFocused = useIsFocused();

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      const data = await fetchMyConversations();
      setConversations(data);
    } catch (err) {
      console.error('Erro ao carregar lista de conversas:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      loadData();
    }
  }, [isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const totalUnread = conversations.reduce((acc, item) => {
    const msgs = item.mensagens || [];
    const count = msgs.filter(
      (m) => m.remetente_id !== currentUser?.id && m.status_leitura !== 'LIDA'
    ).length;
    return acc + count;
  }, 0);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mensagens</Text>
        <Text style={styles.headerSub}>Suas negociações no GiraLivro</Text>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isSeller = currentUser?.id === item.anunciante_id;
            const otherUser = isSeller ? item.interessado : item.anunciante;
            const otherName = otherUser?.full_name || 'Leitor do GiraLivro';

            const book = item.listings?.books;
            const bookTitle = book?.title || item.listings?.title || 'Livro';
            const coverUrl = book?.cover_image_url ? book.cover_image_url.split(',')[0] : null;

            const msgs = item.mensagens || [];
            const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
            const lastText = lastMsg ? lastMsg.conteudo : 'Conversa iniciada';
            const unreadCount = msgs.filter(
              (m) => m.remetente_id !== currentUser?.id && m.status_leitura !== 'LIDA'
            ).length;

            return (
              <Pressable
                style={({ pressed }) => [
                  styles.conversationCard,
                  pressed && { opacity: 0.88 },
                ]}
                onPress={() => navigation.navigate('ChatConversation', { conversa: item })}
                accessibilityLabel={`Conversa com ${otherName} sobre o livro ${bookTitle}`}
              >
                <View style={styles.thumbWrap}>
                  {coverUrl ? (
                    <Image source={{ uri: coverUrl }} style={styles.bookThumb} resizeMode="cover" />
                  ) : (
                    <View style={styles.bookThumbPlaceholder}>
                      <AppIcon name="book-outline" size={22} color={COLORS.primary} />
                    </View>
                  )}
                </View>

                <View style={styles.cardContent}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {otherName}
                    </Text>
                    {lastMsg?.created_at ? (
                      <Text style={styles.timeText}>
                        {new Date(lastMsg.created_at).toLocaleDateString([], {
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </Text>
                    ) : null}
                  </View>

                  <Text style={styles.bookTitleText} numberOfLines={1}>
                    Sobre: <Text style={styles.bookTitleAccent}>{bookTitle}</Text>
                  </Text>

                  <View style={styles.cardFooter}>
                    <Text
                      style={[
                        styles.lastMessageText,
                        unreadCount > 0 && styles.lastMessageUnread,
                      ]}
                      numberOfLines={1}
                    >
                      {lastText}
                    </Text>
                    {unreadCount > 0 ? (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>{unreadCount}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={{ paddingTop: 24 }}>
              <EmptyState
                icon="chatbubbles-outline"
                title="Nenhuma conversa ainda"
                description="Quando você demonstrar interesse em um livro ou receber mensagens sobre seus anúncios, elas aparecerão aqui."
                actionLabel="Explorar livros"
                onAction={() => navigation.navigate('HomeLogado')}
              />
            </View>
          }
        />
      )}

      <BottomTabBar
        navigation={navigation}
        activeTab="ChatList"
        unreadCount={totalUnread}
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: 4,
    paddingBottom: 112,
    gap: 10,
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  thumbWrap: {
    width: 50,
    height: 70,
    borderRadius: RADII.xs,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
  },
  bookThumb: {
    width: '100%',
    height: '100%',
  },
  bookThumbPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
  },
  cardContent: {
    flex: 1,
    marginLeft: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {
    fontFamily: FONTS.title,
    fontSize: 15,
    color: COLORS.text,
    flex: 1,
  },
  timeText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.muted,
    marginLeft: 8,
    fontVariant: ['tabular-nums'],
  },
  bookTitleText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.subtitle,
    marginBottom: 5,
  },
  bookTitleAccent: {
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  lastMessageText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
    flex: 1,
  },
  lastMessageUnread: {
    fontFamily: FONTS.semibold,
    color: COLORS.text,
  },
  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadText: {
    color: COLORS.white,
    fontSize: 11,
    fontFamily: FONTS.bold,
    fontVariant: ['tabular-nums'],
  },
});
