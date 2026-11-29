import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
  Linking,
  Platform,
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
  BrandLogo,
} from '../components/ui';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const scrollViewRef = useRef(null);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.access_token) {
        await AsyncStorage.setItem('@giralivro:token', session.access_token);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleLogin = async () => {
    setErrorMessage('');

    if (!email.trim() || !password) {
      const msg = 'Por favor, preencha seu e-mail e senha.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Atenção', msg);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) throw error;

      if (data?.user) {
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .single();

        if (!existingProfile) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: data.user.user_metadata?.full_name || '',
            email: data.user.email,
            zip_code: data.user.user_metadata?.cep || '',
          });
        }
      }
    } catch (err) {
      console.log('Login error:', err);
      const genericMsg =
        'Não foi possível realizar o login. E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
      setErrorMessage(genericMsg);
      if (Platform.OS !== 'web') Alert.alert('Erro de Login', genericMsg);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const redirectUrl =
        Platform.OS === 'web'
          ? window.location.origin
          : 'giralivro://login-callback';

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectUrl },
      });

      if (error) throw error;

      if (data?.url && Platform.OS !== 'web') {
        const canOpen = await Linking.canOpenURL(data.url);
        if (canOpen) await Linking.openURL(data.url);
      }
    } catch (error) {
      console.log('Google OAuth Error:', error);
      Alert.alert(
        'Login com Google',
        'Não foi possível conectar ao Google OAuth no momento.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader title="Entrar" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandHeader}>
            <BrandLogo size="md" />
            <Text style={styles.subtitle}>
              Acesse sua estante virtual, mensagens e livros desejados.
            </Text>
          </View>

          <PaperCard variant="default" padding={SPACING.lg}>
            {errorMessage ? (
              <View style={styles.errorBanner}>
                <AppIcon name="alert-circle-outline" size={18} color={COLORS.danger} />
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            ) : null}

            <AppInput
              label="E-mail"
              icon="mail-outline"
              placeholder="seu.email@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={(txt) => {
                setEmail(txt);
                if (errorMessage) setErrorMessage('');
              }}
            />

            <AppInput
              label="Senha"
              icon="lock-closed-outline"
              placeholder="Sua senha de acesso"
              secureTextEntry
              autoComplete="password"
              value={password}
              onChangeText={(txt) => {
                setPassword(txt);
                if (errorMessage) setErrorMessage('');
              }}
              containerStyle={{ marginBottom: 8 }}
            />

            <Pressable
              style={styles.forgotLinkWrap}
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={8}
            >
              <Text style={styles.forgotPasswordText}>Esqueceu a senha?</Text>
            </Pressable>

            <AppButton
              title="Entrar"
              onPress={handleLogin}
              loading={loading}
            />

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>ou continue com</Text>
              <View style={styles.dividerLine} />
            </View>

            <AppButton
              title="Continuar com Google"
              variant="outline"
              icon="logo-google"
              onPress={handleGoogleLogin}
              disabled={loading}
            />
          </PaperCard>

          <View style={styles.footerLinkContainer}>
            <Text style={styles.footerText}>Ainda não tem conta? </Text>
            <Pressable onPress={() => navigation.navigate('SignUp')} hitSlop={8}>
              <Text style={styles.footerLink}>Criar conta grátis</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: SPACING.md, paddingBottom: 40, paddingTop: 8 },
  brandHeader: { alignItems: 'center', marginBottom: 20, gap: 8 },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderColor: '#F5C2C2',
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.danger,
    lineHeight: 18,
  },
  forgotLinkWrap: {
    alignSelf: 'flex-end',
    marginBottom: 18,
    paddingVertical: 4,
  },
  forgotPasswordText: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    color: COLORS.primary,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.muted,
    paddingHorizontal: 12,
  },
  footerLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerText: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.subtitle },
  footerLink: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.primary },
});
