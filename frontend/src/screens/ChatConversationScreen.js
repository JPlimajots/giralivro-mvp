import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import {
  fetchMessages,
  sendMessage,
  blockUser,
  reportUser,
  reserveListingForUser,
  cancelReservation,
  concludeNegotiation,
} from '../services/chatService';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, StatusBadge } from '../components/ui';

const REPORT_REASONS = [
  { label: 'Comportamento inadequado', value: 'Comportamento inadequado' },
  { label: 'Tentativa de golpe ou fraude', value: 'Tentativa de fraude' },
  { label: 'Livro não correspondente', value: 'Livro divergente' },
];

export default function ChatConversationScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { conversa: initialConversa, listing: routeListing } = route.params || {};

  const [conversa] = useState(initialConversa || null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [listingStatus, setListingStatus] = useState(
    initialConversa?.listings?.status || routeListing?.status || 'Disponível'
  );
  const [optionsModalVisible, setOptionsModalVisible] = useState(false);
  const [reportStep, setReportStep] = useState(false);

  const flatListRef = useRef(null);
  const channelRef = useRef(null);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (initialConversa?.id) {
        await loadMessages(initialConversa.id);
        setupRealtime(initialConversa.id);
      } else {
        setLoading(false);
      }
    }
    init();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [initialConversa?.id]);

  const loadMessages = async (conversaId) => {
    try {
      setLoading(true);
      const data = await fetchMessages(conversaId);
      setMessages(data);
    } catch (err) {
      console.error('Erro ao carregar mensagens:', err);
      Alert.alert('Erro', 'Não foi possível carregar as mensagens.');
    } finally {
      setLoading(false);
    }
  };

  const setupRealtime = (conversaId) => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`chat_${conversaId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mensagens',
          filter: `conversa_id=eq.${conversaId}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
        }
      )
      .subscribe();

    channelRef.current = channel;
  };

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;

    const textToSend = inputText.trim();
    setInputText('');
    setSending(true);

    try {
      const newMsg = await sendMessage(conversa.id, textToSend);
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    } catch (err) {
      Alert.alert('Erro ao enviar', err.message || 'Falha na entrega da mensagem.');
      setInputText(textToSend);
    } finally {
      setSending(false);
    }
  };

  const otherUserId =
    currentUser?.id === conversa?.anunciante_id
      ? conversa?.interessado_id
      : conversa?.anunciante_id;

  const handleBlock = () => {
    setOptionsModalVisible(false);
    setReportStep(false);
    Alert.alert(
      'Bloquear Usuário',
      'Tem certeza de que deseja bloquear este usuário? Vocês não poderão mais trocar mensagens.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Bloquear',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockUser(otherUserId);
              Alert.alert('Bloqueado', 'Usuário bloqueado com sucesso.');
              navigation.goBack();
            } catch (err) {
              Alert.alert('Erro', 'Não foi possível bloquear o usuário.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const sendReport = async (motivo) => {
    setOptionsModalVisible(false);
    setReportStep(false);
    try {
      await reportUser(otherUserId, conversa?.id, motivo);
      Alert.alert('Denúncia Enviada', 'Obrigado por ajudar a manter a comunidade segura.');
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível registrar a denúncia.');
    }
  };

  const listingData = conversa?.listings || routeListing;
  const isSeller = currentUser?.id === (conversa?.anunciante_id || listingData?.user_id);
  const bookData = listingData?.books;
  const bookTitle = bookData?.title || listingData?.title || 'Livro';
  const coverUrl = bookData?.cover_image_url ? bookData.cover_image_url.split(',')[0] : null;
  const modality = listingData?.transaction_type || 'DISPONÍVEL';
  const otherPersonName =
    currentUser?.id === conversa?.anunciante_id
      ? conversa?.interessado?.full_name || 'Interessado'
      : conversa?.anunciante?.full_name || 'Anunciante';

  const handleReserve = () => {
    const interestedName = conversa?.interessado?.full_name || 'este leitor';
    Alert.alert(
      'Reservar Exemplar',
      `Deseja reservar este livro para ${interestedName}? Outros usuários não poderão iniciar novas conversas sobre ele.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar Reserva',
          onPress: async () => {
            try {
              await reserveListingForUser(
                listingData.id,
                conversa.id,
                conversa.interessado_id,
                conversa.interessado?.full_name
              );
              setListingStatus('Reservado');
              Alert.alert('Sucesso', 'Livro reservado com sucesso!');
            } catch (err) {
              Alert.alert('Erro ao reservar', err.message || 'Falha ao reservar o exemplar.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleCancelReservation = () => {
    Alert.alert(
      'Cancelar Reserva',
      'Tem certeza de que deseja cancelar a reserva? O exemplar voltará a ficar disponível para todos.',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelReservation(listingData.id, conversa.id);
              setListingStatus('Disponível');
              Alert.alert('Reserva Cancelada', 'O exemplar voltou ao status Disponível.');
            } catch (err) {
              Alert.alert('Erro ao cancelar', err.message || 'Falha ao cancelar reserva.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleConclude = () => {
    const modalityName = modality.toUpperCase().includes('VENDA')
      ? 'Venda'
      : modality.toUpperCase().includes('DOA')
        ? 'Doação'
        : 'Troca';

    Alert.alert(
      `Concluir ${modalityName}`,
      `Deseja marcar este exemplar como finalizado (${modalityName})? Esta ação é definitiva e moverá o livro para o histórico.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Concluir Negociação',
          onPress: async () => {
            try {
              await concludeNegotiation(listingData.id, conversa.id, modality);
              setListingStatus(
                modalityName === 'Venda'
                  ? 'Vendido'
                  : modalityName === 'Doação'
                    ? 'Doado'
                    : 'Trocado'
              );
              Alert.alert('Parabéns!', 'Negociação concluída com sucesso!');
            } catch (err) {
              Alert.alert('Erro ao concluir', err.message || 'Falha ao finalizar negociação.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header limpo com menu overflow para ações de segurança */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.8 }]}
          accessibilityLabel="Voltar para a tela anterior"
        >
          <AppIcon name="chevron-back" size={22} color={COLORS.text} />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {otherPersonName}
          </Text>
          <Text style={styles.headerSubtitle}>Negociação GiraLivro</Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.circleBtn, pressed && { opacity: 0.8 }]}
          onPress={() => {
            setReportStep(false);
            setOptionsModalVisible(true);
          }}
          accessibilityLabel="Mais opções da conversa"
        >
          <AppIcon name="ellipsis-vertical" size={19} color={COLORS.text} />
        </Pressable>
      </View>

      {/* Cartão Paper Cut de Contexto do Livro + Ações do Anunciante */}
      <View style={styles.bookContextWrap}>
        <View style={styles.bookSummaryCard}>
          <View style={styles.bookCoverWrap}>
            {coverUrl ? (
              <Image source={{ uri: coverUrl }} style={styles.bookCover} resizeMode="cover" />
            ) : (
              <View style={styles.bookCoverPlaceholder}>
                <AppIcon name="book-outline" size={18} color={COLORS.primary} />
              </View>
            )}
          </View>

          <View style={styles.bookInfo}>
            <Text style={styles.bookTitle} numberOfLines={1}>
              {bookTitle}
            </Text>
            <View style={styles.statusRow}>
              <StatusBadge modality={modality} />
              <StatusBadge
                label={listingStatus}
                tone={listingStatus === 'Reservado' ? 'accent' : 'secondary'}
              />
            </View>
          </View>

          {isSeller ? (
            <View style={styles.negotiationActions}>
              {listingStatus === 'Disponível' || listingStatus === 'ATIVO' ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.actionBtnReserve,
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={handleReserve}
                  accessibilityLabel="Reservar para este interessado"
                >
                  <AppIcon name="bookmark-outline" size={14} color={COLORS.white} />
                  <Text style={styles.actionBtnText}>Reservar</Text>
                </Pressable>
              ) : listingStatus === 'Reservado' ? (
                <View style={styles.reservedActions}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.actionBtnConclude,
                      pressed && { opacity: 0.85 },
                    ]}
                    onPress={handleConclude}
                    accessibilityLabel="Concluir negociação"
                  >
                    <AppIcon name="checkmark" size={14} color={COLORS.white} />
                    <Text style={styles.actionBtnText}>Concluir</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [
                      styles.actionBtnCancel,
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={handleCancelReservation}
                    accessibilityLabel="Cancelar reserva"
                  >
                    <AppIcon name="close" size={15} color={COLORS.subtitle} />
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {/* Mensagens + Barra de Input */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
      >
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
            renderItem={({ item }) => {
              const isMine = item.remetente_id === currentUser?.id;
              const time = item.created_at
                ? new Date(item.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';

              return (
                <View
                  style={[
                    styles.messageRow,
                    isMine ? styles.myMessageRow : styles.otherMessageRow,
                  ]}
                >
                  <View
                    style={[
                      styles.messageBubble,
                      isMine ? styles.myBubble : styles.otherBubble,
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageText,
                        isMine ? styles.myMessageText : styles.otherMessageText,
                      ]}
                    >
                      {item.conteudo}
                    </Text>
                    <View style={styles.messageFooter}>
                      <Text
                        style={[
                          styles.messageTime,
                          isMine ? styles.myMessageTime : styles.otherMessageTime,
                        ]}
                      >
                        {time}
                      </Text>
                      {isMine ? (
                        <AppIcon
                          name={item.status_leitura === 'LIDA' ? 'checkmark-done' : 'checkmark'}
                          size={13}
                          color={
                            item.status_leitura === 'LIDA'
                              ? '#A7F3D0'
                              : 'rgba(255,255,255,0.72)'
                          }
                          style={{ marginLeft: 4 }}
                        />
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <AppIcon name="chatbubble-outline" size={38} color={COLORS.muted} />
                <Text style={styles.emptyText}>
                  Inicie a conversa combinando a troca, venda ou entrega do exemplar.
                </Text>
              </View>
            }
          />
        )}

        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TextInput
            style={styles.textInput}
            placeholder="Digite uma mensagem..."
            placeholderTextColor={COLORS.muted}
            value={inputText}
            onChangeText={setInputText}
            maxLength={1000}
            multiline
            accessibilityLabel="Campo de texto para mensagem"
          />
          <Pressable
            style={({ pressed }) => [
              styles.sendButton,
              (!inputText.trim() || sending) && styles.sendButtonDisabled,
              pressed && inputText.trim() && { opacity: 0.85 },
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
            accessibilityLabel="Enviar mensagem"
          >
            {sending ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <AppIcon name="send" size={18} color={COLORS.white} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Bottom Sheet de Segurança (Denunciar / Bloquear) */}
      <Modal
        visible={optionsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOptionsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              setOptionsModalVisible(false);
              setReportStep(false);
            }}
          />
          <View style={[styles.sheetBox, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.dragHandle} />

            {!reportStep ? (
              <>
                <Text style={styles.sheetTitle}>Segurança da conversa</Text>

                <Pressable
                  style={styles.sheetOption}
                  onPress={() => setReportStep(true)}
                >
                  <View style={[styles.sheetIconBox, { backgroundColor: COLORS.dangerLight }]}>
                    <AppIcon name="flag-outline" size={19} color={COLORS.danger} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetOptionTitle}>Denunciar usuário</Text>
                    <Text style={styles.sheetOptionSub}>
                      Relatar fraude, comportamento inadequado ou anúncio divergente
                    </Text>
                  </View>
                </Pressable>

                <Pressable style={styles.sheetOption} onPress={handleBlock}>
                  <View style={[styles.sheetIconBox, { backgroundColor: COLORS.surfaceMuted }]}>
                    <AppIcon name="ban-outline" size={19} color={COLORS.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetOptionTitle}>Bloquear usuário</Text>
                    <Text style={styles.sheetOptionSub}>
                      Impedir novas mensagens desta pessoa
                    </Text>
                  </View>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.sheetTitle}>Selecione o motivo da denúncia</Text>
                {REPORT_REASONS.map((reason) => (
                  <Pressable
                    key={reason.value}
                    style={styles.reasonBtn}
                    onPress={() => sendReport(reason.value)}
                  >
                    <Text style={styles.reasonBtnText}>{reason.label}</Text>
                    <AppIcon name="chevron-forward" size={17} color={COLORS.muted} />
                  </Pressable>
                ))}
              </>
            )}

            <Pressable
              style={styles.sheetCancelBtn}
              onPress={() => {
                setOptionsModalVisible(false);
                setReportStep(false);
              }}
            >
              <Text style={styles.sheetCancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    gap: 10,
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
  headerInfo: { flex: 1 },
  headerTitle: { fontFamily: FONTS.title, fontSize: 16, color: COLORS.text },
  headerSubtitle: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle },
  bookContextWrap: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  bookSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    ...SHADOWS.paper,
  },
  bookCoverWrap: {
    width: 40,
    height: 54,
    borderRadius: RADII.xs,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
  },
  bookCover: { width: '100%', height: '100%' },
  bookCoverPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
  },
  bookInfo: { marginLeft: 10, flex: 1 },
  bookTitle: { fontFamily: FONTS.title, fontSize: 14, color: COLORS.text, marginBottom: 4 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  negotiationActions: { marginLeft: 8 },
  reservedActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  actionBtnReserve: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  actionBtnConclude: {
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  actionBtnCancel: {
    width: 32,
    height: 32,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnText: { color: COLORS.white, fontSize: 12, fontFamily: FONTS.semibold },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  messagesList: { paddingHorizontal: SPACING.md, paddingVertical: 14 },
  messageRow: { flexDirection: 'row', marginBottom: 10 },
  myMessageRow: { justifyContent: 'flex-end' },
  otherMessageRow: { justifyContent: 'flex-start' },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  myBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 5,
    ...SHADOWS.paper,
  },
  otherBubble: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  messageText: { fontSize: 14, fontFamily: FONTS.regular, lineHeight: 20 },
  myMessageText: { color: COLORS.white },
  otherMessageText: { color: COLORS.text },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  messageTime: { fontSize: 11, fontFamily: FONTS.regular, fontVariant: ['tabular-nums'] },
  myMessageTime: { color: 'rgba(255,255,255,0.75)' },
  otherMessageTime: { color: COLORS.muted },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.subtitle,
    textAlign: 'center',
    paddingHorizontal: 32,
    fontFamily: FONTS.regular,
    lineHeight: 20,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 110,
    color: COLORS.text,
    fontFamily: FONTS.regular,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.paper,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.disabled,
    shadowOpacity: 0,
    elevation: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'flex-end',
  },
  sheetBox: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
    gap: 10,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: COLORS.text,
    marginBottom: 6,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  sheetIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetOptionTitle: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  sheetOptionSub: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, marginTop: 2 },
  reasonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  reasonBtnText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.text },
  sheetCancelBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
  sheetCancelText: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.subtitle },
});
