import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SPACING } from '../constants/theme';
import { AppIcon, PaperCard, AppInput, AppButton, BrandLogo } from '../components/ui';

export default function ResetPasswordScreen({ status, onReturn }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [completed, setCompleted] = useState(false);
  const busy = useRef(false);

  const handleSave = async () => {
    if (busy.current || completed || status !== 'ready') return;
    setErrorMessage('');
    if (password.length < 6) {
      setErrorMessage('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmation) {
      setErrorMessage('As senhas não coincidem.');
      return;
    }
    busy.current = true;
    setLoading(true);
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !data.session) {
        setErrorMessage('Sua sessão expirou. Solicite um novo link de recuperação.');
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(
          error.code === 'same_password'
            ? 'Escolha uma senha diferente da atual.'
            : 'Não foi possível salvar a senha. Confira os requisitos ou solicite um novo link.'
        );
        return;
      }
      setPassword('');
      setConfirmation('');
      setCompleted(true);
    } catch {
      setErrorMessage(
        'Não foi possível salvar a senha. Verifique sua conexão e tente novamente.'
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const handleReturn = async (screen) => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setErrorMessage('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      onReturn(screen);
    } catch {
      setErrorMessage('Não foi possível encerrar esta sessão. Tente novamente.');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoWrap}>
            <BrandLogo size="md" />
          </View>

          <PaperCard variant="elevated" padding={SPACING.lg} style={styles.card}>
            <View style={styles.iconCircle}>
              <AppIcon
                name={completed ? 'checkmark-circle-outline' : 'lock-closed-outline'}
                size={28}
                color={completed ? COLORS.secondary : COLORS.primary}
              />
            </View>

            <Text style={styles.title}>Redefinir senha</Text>

            {status === 'checking' ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
            ) : (
              <>
                <Text style={styles.description}>
                  {completed
                    ? 'Senha alterada com sucesso. Entre com sua nova senha.'
                    : status === 'ready'
                      ? 'Escolha uma nova senha para sua conta.'
                      : 'Este link é inválido, expirou ou já foi utilizado. Solicite um novo link de recuperação.'}
                </Text>

                {errorMessage ? (
                  <View style={styles.errorBox} accessibilityRole="alert">
                    <AppIcon name="alert-circle-outline" size={18} color={COLORS.danger} />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                ) : null}

                {status === 'ready' && !completed ? (
                  <>
                    <AppInput
                      label="Nova senha"
                      icon="lock-closed-outline"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      autoCapitalize="none"
                      autoComplete="new-password"
                      editable={!loading}
                      placeholder="Mínimo de 6 caracteres"
                    />
                    <AppInput
                      label="Confirmar nova senha"
                      icon="lock-closed-outline"
                      value={confirmation}
                      onChangeText={setConfirmation}
                      secureTextEntry
                      autoCapitalize="none"
                      autoComplete="new-password"
                      editable={!loading}
                      placeholder="Repita a nova senha"
                      onSubmitEditing={handleSave}
                    />
                    <AppButton
                      title="Salvar nova senha"
                      onPress={handleSave}
                      loading={loading}
                    />
                  </>
                ) : null}

                <AppButton
                  title={completed ? 'Ir para o login' : 'Solicitar novo link'}
                  variant={completed ? 'primary' : 'ghost'}
                  disabled={loading}
                  onPress={() => handleReturn(completed ? 'Login' : 'ForgotPassword')}
                  style={{ marginTop: 12 }}
                />
              </>
            )}
          </PaperCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  logoWrap: { marginBottom: 20 },
  card: { width: '100%', maxWidth: 440 },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.subtitle,
    textAlign: 'center',
    marginBottom: 20,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: '#F5C2C2',
    padding: 12,
    borderRadius: RADII.sm,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.danger,
    lineHeight: 18,
  },
});
