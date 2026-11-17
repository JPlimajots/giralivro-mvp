import React, { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';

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
        setErrorMessage(error.code === 'same_password'
          ? 'Escolha uma senha diferente da atual.'
          : 'Não foi possível salvar a senha. Confira os requisitos ou solicite um novo link.');
        return;
      }
      setPassword('');
      setConfirmation('');
      setCompleted(true);
    } catch {
      setErrorMessage('Não foi possível salvar a senha. Verifique sua conexão e tente novamente.');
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
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>Redefinir senha</Text>
          {status === 'checking' ? <ActivityIndicator color="#1E88E5" /> : (
            <>
              <Text style={styles.description}>
                {completed ? 'Senha alterada com sucesso. Entre com sua nova senha.'
                  : status === 'ready' ? 'Escolha uma nova senha para sua conta.'
                    : 'Este link é inválido, expirou ou já foi utilizado. Solicite um novo link de recuperação.'}
              </Text>
              {!!errorMessage && <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text>}
              {status === 'ready' && !completed && (
                <>
                  <Text style={styles.label}>Nova senha</Text>
                  <TextInput style={styles.input} value={password} onChangeText={setPassword}
                    secureTextEntry autoCapitalize="none" autoComplete="new-password"
                    editable={!loading} accessibilityLabel="Nova senha" placeholder="Mínimo de 6 caracteres" />
                  <Text style={styles.label}>Confirmar nova senha</Text>
                  <TextInput style={styles.input} value={confirmation} onChangeText={setConfirmation}
                    secureTextEntry autoCapitalize="none" autoComplete="new-password"
                    editable={!loading} accessibilityLabel="Confirmar nova senha" onSubmitEditing={handleSave} />
                  <TouchableOpacity style={styles.button} onPress={handleSave} disabled={loading} accessibilityRole="button">
                    {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Salvar nova senha</Text>}
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity style={styles.link} disabled={loading} accessibilityRole="button"
                onPress={() => handleReturn(completed ? 'Login' : 'ForgotPassword')}>
                <Text style={styles.linkText}>{completed ? 'Ir para o login' : 'Solicitar novo link'}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F6' },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 440 },
  title: { fontFamily: 'Nunito_700Bold', fontSize: 24, color: '#1E88E5', marginBottom: 16 },
  description: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, color: '#4F4F4F', marginBottom: 24 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#333', marginBottom: 8 },
  input: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, padding: 16, marginBottom: 20, fontSize: 16 },
  error: { color: '#D32F2F', backgroundColor: '#FFEBEE', padding: 14, borderRadius: 8, marginBottom: 20 },
  button: { backgroundColor: '#1E88E5', borderRadius: 27, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFF', fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  link: { minHeight: 48, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: '#1E88E5', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
