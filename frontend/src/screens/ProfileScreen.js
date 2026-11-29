import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { getAddressFromCep } from '../services/cep';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import {
  AppIcon,
  PaperCard,
  AppInput,
  AppButton,
  Chip,
  BottomTabBar,
} from '../components/ui';

export default function ProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [locationName, setLocationName] = useState('');

  const [editName, setEditName] = useState('');
  const [editCep, setEditCep] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editObjectives, setEditObjectives] = useState([]);
  const [updating, setUpdating] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      const { count: listingsCount } = await supabase
        .from('listings')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      const realCount = listingsCount || 0;
      const zip = profileData?.zip_code || user.user_metadata?.cep || '';

      if (zip) {
        const addr = await getAddressFromCep(zip);
        const cleanZip = String(zip).replace(/\D/g, '');
        const maskedZip = cleanZip.length === 8 ? `${cleanZip.slice(0, 5)}-${cleanZip.slice(5)}` : zip;
        setLocationName(addr?.formatted || `CEP ${maskedZip}`);
      } else {
        setLocationName('');
      }

      const userObjectives = profileData?.objectives || user.user_metadata?.objectives || [];

      const userProfile = {
        id: user.id,
        full_name: profileData?.full_name || user.user_metadata?.full_name || 'Usuário',
        email: profileData?.email || user.email,
        whatsapp: profileData?.whatsapp || '',
        zip_code: zip,
        objectives: Array.isArray(userObjectives) ? userObjectives : [],
        impact: {
          saved_books_count: realCount,
          paper_saved_kg: (realCount * 0.4).toFixed(1).replace('.', ','),
        },
      };

      setProfile(userProfile);
      setEditName(userProfile.full_name);
      setEditCep(userProfile.zip_code);
      setEditWhatsapp(userProfile.whatsapp);
      setEditObjectives(userProfile.objectives);
    } catch (error) {
      console.log('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Atenção', 'O nome não pode ficar em branco.');
      return;
    }

    setUpdating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const cleanCep = editCep.trim();
      const cleanWa = editWhatsapp.trim();

      await supabase.auth.updateUser({
        data: {
          full_name: editName.trim(),
          cep: cleanCep,
          objectives: editObjectives,
        },
      });

      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: editName.trim(),
        zip_code: cleanCep,
        whatsapp: cleanWa,
        email: user.email,
      });
      if (error) throw error;

      if (cleanCep) {
        const addr = await getAddressFromCep(cleanCep);
        const digits = String(cleanCep).replace(/\D/g, '');
        const masked = digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : cleanCep;
        setLocationName(addr?.formatted || `CEP ${masked}`);
      } else {
        setLocationName('');
      }

      setProfile((prev) => ({
        ...prev,
        full_name: editName.trim(),
        zip_code: cleanCep,
        whatsapp: cleanWa,
        objectives: editObjectives,
      }));
      setEditModalVisible(false);
      Alert.alert('Sucesso', 'Perfil atualizado com sucesso!');
    } catch (error) {
      console.log('Update error:', error);
      Alert.alert('Erro', 'Não foi possível atualizar o perfil.');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await AsyncStorage.removeItem('@giralivro:token');
      await supabase.auth.signOut();
    } catch (e) {
      console.log('Erro ao sair:', e);
    } finally {
      setLoggingOut(false);
      setLogoutModalVisible(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando perfil...</Text>
      </SafeAreaView>
    );
  }

  const initial = (profile?.full_name || 'L').trim().charAt(0).toUpperCase();
  const impact = profile?.impact || { saved_books_count: 0, paper_saved_kg: '0,0' };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Meu perfil</Text>
        <Pressable
          onPress={() => setEditModalVisible(true)}
          accessibilityLabel="Editar perfil"
          style={({ pressed }) => [styles.editCircleBtn, pressed && { opacity: 0.8 }]}
        >
          <AppIcon name="create-outline" size={20} color={COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Bento Card: Identidade */}
        <PaperCard variant="default" padding={SPACING.lg}>
          <View style={styles.identityRow}>
            <View style={styles.avatarBox}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {profile?.full_name}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {profile?.email}
              </Text>
            </View>
          </View>

          <View style={styles.infoList}>
            <Pressable
              onPress={() => setEditModalVisible(true)}
              style={styles.infoRow}
            >
              <AppIcon name="location-outline" size={16} color={COLORS.primary} />
              <Text style={styles.infoText} numberOfLines={1}>
                {locationName || 'CEP não cadastrado — toque para adicionar'}
              </Text>
            </Pressable>

            {profile?.whatsapp ? (
              <View style={styles.infoRow}>
                <AppIcon name="logo-whatsapp" size={16} color={COLORS.secondary} />
                <Text style={styles.infoText}>WhatsApp: {profile.whatsapp}</Text>
              </View>
            ) : null}

            {profile?.objectives && profile.objectives.length > 0 ? (
              <View style={styles.infoRow}>
                <AppIcon name="compass-outline" size={16} color={COLORS.accent} />
                <Text style={styles.infoText}>
                  Objetivos:{' '}
                  {profile.objectives
                    .map((o, idx) => (idx === 0 ? o.charAt(0).toUpperCase() + o.slice(1) : o.toLowerCase()))
                    .join(', ')}
                </Text>
              </View>
            ) : null}
          </View>
        </PaperCard>

        {/* Bento Card: Impacto GiraLivro */}
        <PaperCard variant="tintGreen" padding={SPACING.lg}>
          <View style={styles.impactHeader}>
            <AppIcon name="leaf-outline" size={20} color={COLORS.secondary} />
            <Text style={styles.impactTitle}>Seu impacto no GiraLivro</Text>
          </View>

          <Text style={styles.impactMessage}>
            Você já disponibilizou{' '}
            <Text style={styles.highlightText}>
              {impact.saved_books_count}{' '}
              {impact.saved_books_count === 1 ? 'livro' : 'livros'}
            </Text>{' '}
            na comunidade!
          </Text>

          <View style={styles.bentoMetricsRow}>
            <View style={styles.metricTile}>
              <Text style={styles.metricNumber}>{impact.saved_books_count}</Text>
              <Text style={styles.metricLabel}>Livros circulados</Text>
            </View>
            <View style={styles.metricTile}>
              <Text style={styles.metricNumber}>~{impact.paper_saved_kg} kg</Text>
              <Text style={styles.metricLabel}>Papel poupado</Text>
            </View>
          </View>
        </PaperCard>

        {/* Menu agrupado Paper Cut */}
        <Text style={styles.sectionTitle}>Sua estante e desejos</Text>
        <PaperCard variant="default" padding={0} style={styles.menuCard}>
          <MenuRow
            icon="library-outline"
            iconBg={COLORS.primaryLight}
            iconColor={COLORS.primary}
            title="Gerenciar minha estante"
            subtitle="Veja, marque como negociado ou edite anúncios"
            onPress={() => navigation.navigate('MyVirtualShelf')}
          />
          <View style={styles.menuDivider} />
          <MenuRow
            icon="add-circle-outline"
            iconBg={COLORS.secondaryLight}
            iconColor={COLORS.secondary}
            title="Cadastrar novos livros"
            subtitle="Adicione obras paradas na sua estante"
            onPress={() => navigation.navigate('AddBookPhoto')}
          />
          <View style={styles.menuDivider} />
          <MenuRow
            icon="heart-outline"
            iconBg={COLORS.accentLight}
            iconColor={COLORS.accent}
            title="Livros desejados"
            subtitle="Receba alertas quando alguém anunciar"
            onPress={() => navigation.navigate('Wishlist')}
          />
        </PaperCard>

        <AppButton
          title="Sair da conta"
          variant="dangerSoft"
          icon="log-out-outline"
          onPress={() => setLogoutModalVisible(true)}
          style={{ marginTop: 6 }}
        />
      </ScrollView>

      <BottomTabBar navigation={navigation} activeTab="Profile" />

      {/* Modal de Edição de Perfil */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlayBottom}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setEditModalVisible(false)} />
          <View style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.dragHandle} />
            <Text style={styles.modalTitle}>Editar dados do perfil</Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <AppInput
                label="Nome completo"
                value={editName}
                onChangeText={setEditName}
                placeholder="Seu nome"
              />
              <AppInput
                label="WhatsApp para contato (opcional)"
                value={editWhatsapp}
                onChangeText={setEditWhatsapp}
                placeholder="Ex: 81988887777"
                keyboardType="phone-pad"
              />
              <AppInput
                label="CEP"
                value={editCep}
                onChangeText={setEditCep}
                placeholder="Ex: 51020-010"
                keyboardType="numeric"
              />

              <Text style={styles.objectivesLabel}>Objetivos de uso</Text>
              <View style={styles.objectivesWrap}>
                {['comprar', 'vender', 'trocar', 'doar'].map((obj) => {
                  const isSelected = editObjectives.includes(obj);
                  return (
                    <Chip
                      key={obj}
                      label={obj.charAt(0).toUpperCase() + obj.slice(1)}
                      selected={isSelected}
                      onPress={() => {
                        if (isSelected) {
                          setEditObjectives(editObjectives.filter((o) => o !== obj));
                        } else {
                          setEditObjectives([...editObjectives, obj]);
                        }
                      }}
                    />
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalButtonsRow}>
              <AppButton
                title="Cancelar"
                variant="outline"
                size="md"
                onPress={() => setEditModalVisible(false)}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Salvar"
                size="md"
                onPress={handleUpdateProfile}
                loading={updating}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal de Confirmação de Logout */}
      <Modal
        visible={logoutModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setLogoutModalVisible(false)}
      >
        <View style={styles.modalOverlayCenter}>
          <PaperCard variant="elevated" padding={SPACING.lg} style={styles.confirmCard}>
            <View style={styles.logoutIconCircle}>
              <AppIcon name="log-out-outline" size={24} color={COLORS.danger} />
            </View>
            <Text style={styles.confirmTitle}>Sair da conta</Text>
            <Text style={styles.confirmDesc}>
              Deseja realmente encerrar sua sessão no GiraLivro?
            </Text>

            <View style={styles.modalButtonsRow}>
              <AppButton
                title="Cancelar"
                variant="outline"
                size="md"
                disabled={loggingOut}
                onPress={() => setLogoutModalVisible(false)}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Sair agora"
                variant="danger"
                size="md"
                loading={loggingOut}
                onPress={handleConfirmLogout}
                style={{ flex: 1 }}
              />
            </View>
          </PaperCard>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function MenuRow({ icon, iconBg, iconColor, title, subtitle, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: COLORS.background }]}
    >
      <View style={[styles.menuIconBox, { backgroundColor: iconBg }]}>
        <AppIcon name={icon} size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSub}>{subtitle}</Text>
      </View>
      <AppIcon name="chevron-forward" size={18} color={COLORS.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: { marginTop: 12, fontFamily: FONTS.regular, color: COLORS.subtitle },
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
  editCircleBtn: {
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
    paddingBottom: 112,
    gap: 14,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  avatarBox: {
    width: 54,
    height: 54,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontFamily: FONTS.display, fontSize: 22, color: COLORS.white },
  userName: { fontFamily: FONTS.display, fontSize: 20, color: COLORS.text },
  userEmail: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.subtitle, marginTop: 2 },
  infoList: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoText: { flex: 1, fontFamily: FONTS.regular, fontSize: 13, color: COLORS.subtitle },
  impactHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  impactTitle: { fontFamily: FONTS.title, fontSize: 17, color: COLORS.secondary },
  impactMessage: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 14,
  },
  highlightText: { fontFamily: FONTS.bold, color: COLORS.secondary },
  bentoMetricsRow: { flexDirection: 'row', gap: 10 },
  metricTile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#CBE7D3',
  },
  metricNumber: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: COLORS.secondary,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.subtitle, marginTop: 2 },
  sectionTitle: {
    fontFamily: FONTS.title,
    fontSize: 16,
    color: COLORS.text,
    marginTop: 4,
    marginBottom: -4,
  },
  menuCard: { overflow: 'hidden' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  menuIconBox: {
    width: 42,
    height: 42,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.text },
  menuSub: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, marginTop: 2 },
  menuDivider: { height: 1, backgroundColor: COLORS.border, marginLeft: 68 },
  modalOverlayBottom: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
    maxHeight: '86%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.text,
    marginBottom: 16,
  },
  objectivesLabel: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    color: COLORS.text,
    marginBottom: 8,
  },
  objectivesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  confirmCard: {
    alignItems: 'center',
  },
  logoutIconCircle: {
    width: 52,
    height: 52,
    borderRadius: RADII.md,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmTitle: { fontFamily: FONTS.display, fontSize: 20, color: COLORS.text, marginBottom: 6 },
  confirmDesc: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
});
