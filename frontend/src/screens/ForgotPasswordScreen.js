import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SPACING } from '../constants/theme';
import {
  AppHeader,
  AppIcon,
  PaperCard,
  AppInput,
  AppButton,
} from '../components/ui';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleSendResetEmail = async () => {
    setStatusMessage(null);

    if (!email.trim()) {
      const msg = 'Por favor, informe seu endereço de e-mail.';
      setStatusMessage({ type: 'error', text: msg });
      if (Platform.OS !== 'web') Alert.alert('Atenção', msg);
      return;
    }

    setLoading(true);
    try {
      const options =
        Platform.OS === 'web'
          ? { redirectTo: `${window.location.origin}${window.location.pathname}?recovery=1` }
          : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), options);
      if (error) throw error;

      const successMsg =
        'Se este e-mail estiver cadastrado em nossa plataforma, você receberá um link com as instruções para redefinir sua senha em instantes. Verifique sua caixa de entrada e spam.';
      setStatusMessage({ type: 'success', text: successMsg });
      if (Platform.OS !== 'web') Alert.alert('Instruções Enviadas', successMsg);
    } catch (err) {
      const errorMsg =
        'Não foi possível enviar as instruções agora. Verifique sua conexão e tente novamente em alguns instantes.';
      setStatusMessage({ type: 'error', text: errorMsg });
      if (Platform.OS !== 'web') Alert.alert('Falha no envio', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader title="Recuperar Senha" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <PaperCard variant="default" padding={SPACING.lg}>
            <View style={styles.iconContainer}>
              <AppIcon name="key-outline" size={28} color={COLORS.primary} />
            </View>

            <Text style={styles.title}>Esqueceu sua senha?</Text>
            <Text style={styles.subtitle}>
              Digite o e-mail cadastrado na sua conta para enviarmos um link de redefinição.
            </Text>

            {statusMessage ? (
              <View
                style={[
                  styles.banner,
                  statusMessage.type === 'success' ? styles.bannerSuccess : styles.bannerError,
                ]}
              >
                <AppIcon
                  name={
                    statusMessage.type === 'success'
                      ? 'checkmark-circle-outline'
                      : 'alert-circle-outline'
                  }
                  size={19}
                  color={statusMessage.type === 'success' ? COLORS.secondary : COLORS.danger}
                />
                <Text
                  style={[
                    styles.bannerText,
                    statusMessage.type === 'success'
                      ? styles.bannerTextSuccess
                      : styles.bannerTextError,
                  ]}
                >
                  {statusMessage.text}
                </Text>
              </View>
            ) : null}

            <AppInput
              label="E-mail da sua conta"
              icon="mail-outline"
              placeholder="exemplo@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={(txt) => {
                setEmail(txt);
                if (statusMessage) setStatusMessage(null);
              }}
            />

            <AppButton
              title="Enviar Instruções"
              icon="send-outline"
              onPress={handleSendResetEmail}
              loading={loading}
            />
          </PaperCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: SPACING.md, paddingTop: 16, paddingBottom: 40 },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    alignSelf: 'center',
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: RADII.sm,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  bannerSuccess: { backgroundColor: COLORS.secondaryLight, borderColor: '#BEE3C9' },
  bannerError: { backgroundColor: COLORS.dangerLight, borderColor: '#F5C2C2' },
  bannerText: { flex: 1, fontFamily: FONTS.medium, fontSize: 13, lineHeight: 19 },
  bannerTextSuccess: { color: COLORS.secondary },
  bannerTextError: { color: COLORS.danger },
});
