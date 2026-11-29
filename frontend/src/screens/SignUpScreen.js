import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SPACING } from '../constants/theme';
import {
  AppHeader,
  AppIcon,
  PaperCard,
  AppInput,
  AppButton,
} from '../components/ui';

export default function SignUpScreen({ navigation, route }) {
  const {
    onboardingObjectives = [],
    onboardingCep = '',
    onboardingGenres = [],
    interestedBookId = null,
  } = route.params || {};

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cep, setCep] = useState(onboardingCep);
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false);
  const submissionLocked = useRef(false);

  const showMessage = (title, message) => {
    if (Platform.OS === 'web') {
      setDialog({ title, message });
    } else {
      Alert.alert(title, message);
    }
  };

  const handleSignUp = async () => {
    if (submissionLocked.current) return;
    if (!fullName || !email || !password) {
      showMessage('Campos Obrigatórios', 'Por favor, preencha nome, e-mail e senha.');
      return;
    }

    if (password.length < 6) {
      showMessage('Senha Fraca', 'A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    submissionLocked.current = true;
    let authAccepted = false;
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            cep: cep.trim(),
            favorite_genres: onboardingGenres,
            objectives: onboardingObjectives,
          },
        },
      });
      if (error) {
        if (
          error.code === 'user_already_exists' ||
          error.code === 'email_exists' ||
          error.message === 'User already registered'
        ) {
          showMessage(
            'E-mail já cadastrado',
            'Este e-mail já está cadastrado. Faça login ou recupere sua senha.'
          );
          return;
        }
        throw error;
      }

      if (!data?.user) {
        throw new Error('Não foi possível confirmar o cadastro. Tente novamente.');
      }

      authAccepted = true;
      setRegistrationSubmitted(true);
      const token = data.session?.access_token;

      if (!token) {
        showMessage(
          'Verifique seu e-mail',
          'Se recebeu um link de confirmação, confirme seu e-mail antes de entrar. Se já possui uma conta, faça login ou recupere sua senha.'
        );
        return;
      }

      if (data?.user) {
        const { error: profileError } = await supabase.from('profiles').insert({
          id: data.user.id,
          full_name: fullName.trim(),
          email: email.trim(),
          zip_code: cep.trim(),
        });
        if (profileError) {
          if (profileError.code === '23505') {
            showMessage(
              'Perfil já existente',
              'Já existe um perfil para este cadastro. Os dados existentes foram preservados. Faça login para acessar sua conta.'
            );
            return;
          }
          showMessage(
            'Perfil não salvo',
            `A autenticação retornou um usuário, mas não foi possível salvar o perfil: ${profileError.message || 'Erro ao gravar os dados.'}\n\nSe recebeu um e-mail de confirmação, confirme-o antes de fazer login.`
          );
          return;
        }

        if (interestedBookId) {
          try {
            await supabase.from('wishlist').upsert({
              user_id: data.user.id,
              book_id: interestedBookId,
            });
          } catch (wErr) {
            console.log('Notice: Auto wishlist error:', wErr);
          }
        }
      }

      if (token) {
        await AsyncStorage.setItem('@giralivro:token', token);
        showMessage('Conta Criada!', 'Seu cadastro foi realizado com sucesso!');
      }
    } catch (error) {
      console.log('SignUp error:', error);
      showMessage(
        'Erro no Cadastro',
        error.message ||
          'Não foi possível concluir o cadastro. Verifique sua conexão ou tente outro e-mail.'
      );
    } finally {
      if (!authAccepted) submissionLocked.current = false;
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader title="Criar Conta" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Crie sua conta grátis</Text>
          <Text style={styles.subtitle}>
            Junte-se à comunidade GiraLivro para trocar, vender e doar livros perto de você.
          </Text>

          <PaperCard variant="default" padding={SPACING.lg}>
            <AppInput
              label="Nome Completo"
              icon="person-outline"
              placeholder="Ex: Camila Silva"
              autoComplete="name"
              value={fullName}
              onChangeText={setFullName}
            />

            <AppInput
              label="E-mail"
              icon="mail-outline"
              placeholder="seu.email@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
            />

            <AppInput
              label="Senha (mínimo 6 caracteres)"
              icon="lock-closed-outline"
              placeholder="Escolha uma senha forte"
              secureTextEntry
              autoComplete="new-password"
              value={password}
              onChangeText={setPassword}
            />

            <AppInput
              label="CEP de Entrega / Troca"
              icon="location-outline"
              placeholder="51020-010"
              keyboardType="numeric"
              value={cep}
              onChangeText={setCep}
              containerStyle={{ marginBottom: 12 }}
            />

            {onboardingObjectives.length > 0 || onboardingGenres.length > 0 ? (
              <View style={styles.preferencesBadge}>
                <AppIcon name="checkmark-circle-outline" size={18} color={COLORS.secondary} />
                <Text style={styles.preferencesText}>
                  {[
                    onboardingObjectives.length > 0
                      ? `Objetivos: ${onboardingObjectives.join(', ')}`
                      : '',
                    onboardingGenres.length > 0
                      ? `Gêneros: ${onboardingGenres.join(', ')}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
            ) : null}

            <AppButton
              title="Concluir Cadastro"
              variant="secondary"
              icon="checkmark-circle-outline"
              onPress={handleSignUp}
              loading={loading}
              disabled={registrationSubmitted}
            />
          </PaperCard>

          <View style={styles.footerLinkContainer}>
            <Text style={styles.footerText}>Já tem uma conta? </Text>
            <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
              <Text style={styles.footerLink}>Fazer Login</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {Platform.OS === 'web' ? (
        <Modal
          visible={dialog !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setDialog(null)}
        >
          <View style={styles.dialogOverlay}>
            <PaperCard variant="elevated" padding={SPACING.lg} style={styles.dialogCard}>
              <Text style={styles.dialogTitle} accessibilityRole="header">
                {dialog?.title}
              </Text>
              <ScrollView style={styles.dialogBody}>
                <Text style={styles.dialogMessage}>{dialog?.message}</Text>
              </ScrollView>
              <AppButton
                title="OK"
                size="md"
                onPress={() => setDialog(null)}
                style={{ marginTop: 16 }}
              />
            </PaperCard>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: SPACING.md, paddingBottom: 40, paddingTop: 8 },
  title: { fontFamily: FONTS.display, fontSize: 24, color: COLORS.text, marginBottom: 6 },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    lineHeight: 20,
    marginBottom: 18,
  },
  preferencesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.secondaryLight,
    padding: 12,
    borderRadius: RADII.sm,
    marginBottom: 16,
  },
  preferencesText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.secondary,
    flex: 1,
    lineHeight: 18,
  },
  footerLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerText: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.subtitle },
  footerLink: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.primary },
  dialogOverlay: {
    flex: 1,
    backgroundColor: COLORS.scrim,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '85%',
  },
  dialogTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.text,
    marginBottom: 10,
  },
  dialogBody: { flexGrow: 0, flexShrink: 1 },
  dialogMessage: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.subtitle,
  },
});
