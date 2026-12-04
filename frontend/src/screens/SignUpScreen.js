import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { syncOnboardingWishlist } from '../services/onboarding';

export default function SignUpScreen({ navigation, route }) {
  const { onboardingObjectives = [], onboardingCep = '', onboardingGenres = [], onboardingBooks = [], interestedBookId = null } = route.params || {};
  // Livros marcados na vitrine + o livro tocado no painel do visitante (sem repetir)
  const interestBookIds = [...new Set([...onboardingBooks, interestedBookId].filter(Boolean))];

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
      // Cadastro direto no Supabase (sem precisar de backend)
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            cep: cep.trim(),
            favorite_genres: onboardingGenres,
            objectives: onboardingObjectives,
            interest_book_ids: interestBookIds,
          },
        },
      });
      if (error) {
        if (error.code === 'user_already_exists' || error.code === 'email_exists'
          || error.message === 'User already registered') {
          showMessage('E-mail já cadastrado', 'Este e-mail já está cadastrado. Faça login ou recupere sua senha.');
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

      // Sem sessão, a resposta não comprova a criação de uma nova conta.
      // O fluxo de login já cria o perfil ausente após a autenticação.
      if (!token) {
        showMessage(
          'Verifique seu e-mail',
          'Se recebeu um link de confirmação, confirme seu e-mail antes de entrar. Se já possui uma conta, faça login ou recupere sua senha.'
        );
        return;
      }

      // Os objetivos permanecem nos metadados do usuário, não na tabela profiles.
      // O trigger on_auth_user_created já cria o perfil (id, full_name, email) no banco;
      // por isso usamos upsert para completar o CEP em vez de insert (que daria 23505).
      if (data?.user) {
        const { error: profileError } = await supabase.from('profiles').upsert(
          {
            id: data.user.id,
            full_name: fullName.trim(),
            email: email.trim(),
            zip_code: cep.trim(),
          },
          { onConflict: 'id' }
        );
        if (profileError) {
          if (profileError.code === '23505') {
            showMessage('Perfil já existente', 'Já existe um perfil para este cadastro. Os dados existentes foram preservados. Faça login para acessar sua conta.');
            return;
          }
          showMessage(
            'Perfil não salvo',
            `A autenticação retornou um usuário, mas não foi possível salvar o perfil: ${profileError.message || 'Erro ao gravar os dados.'}\n\nSe recebeu um e-mail de confirmação, confirme-o antes de fazer login.`
          );
          return;
        }

        // Livros de interesse do primeiro acesso vão para a wishlist do novo usuário
        await syncOnboardingWishlist(data.user);
      }

      if (token) {
        await AsyncStorage.setItem('@giralivro:token', token);
        showMessage('Conta Criada!', 'Seu cadastro foi realizado com sucesso!');
        // O listener do App.js vai detectar o login e navegar automaticamente
      }
    } catch (error) {
      console.log('SignUp error:', error);
      showMessage(
        'Erro no Cadastro',
        error.message || 'Não foi possível concluir o cadastro. Verifique sua conexão ou tente outro e-mail.'
      );
    } finally {
      if (!authAccepted) submissionLocked.current = false;
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Criar Conta</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>CRIE UMA CONTA GRÁTIS</Text>
        <Text style={styles.subtitle}>
          Junte-se à comunidade GiraLivro para trocar, vender e doar livros perto de você.
        </Text>

        {/* Nome Completo */}
        <Text style={styles.label}>Nome Completo</Text>
        <View style={styles.inputContainer}>
          <Feather name="user" size={20} color="#666" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Ex: Camila Silva"
            placeholderTextColor="#9E9E9E"
            value={fullName}
            onChangeText={setFullName}
          />
        </View>

        {/* E-mail */}
        <Text style={styles.label}>E-mail</Text>
        <View style={styles.inputContainer}>
          <Feather name="mail" size={20} color="#666" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="seu.email@exemplo.com"
            placeholderTextColor="#9E9E9E"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        {/* Senha */}
        <Text style={styles.label}>Senha (mínimo 6 caracteres)</Text>
        <View style={styles.inputContainer}>
          <Feather name="lock" size={20} color="#666" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Escolha uma senha forte"
            placeholderTextColor="#9E9E9E"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        {/* CEP / Localização */}
        <Text style={styles.label}>CEP de Entrega / Troca</Text>
        <View style={styles.inputContainer}>
          <Feather name="map-pin" size={20} color="#666" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="51020-010"
            placeholderTextColor="#9E9E9E"
            keyboardType="numeric"
            value={cep}
            onChangeText={setCep}
          />
        </View>

        {/* Banner de preferências salvas */}
        {onboardingObjectives.length > 0 || onboardingGenres.length > 0 ? (
          <View style={styles.preferencesBadge}>
            <Feather name="check-circle" size={18} color="#43A047" style={{ marginRight: 8 }} />
            <Text style={styles.preferencesText}>
              {[
                onboardingObjectives.length > 0 ? `Objetivos: ${onboardingObjectives.join(', ')}` : '',
                onboardingGenres.length > 0 ? `Gêneros: ${onboardingGenres.join(', ')}` : '',
              ].filter(Boolean).join(' • ')}
            </Text>
          </View>
        ) : null}

        {/* Botão Finalizar Cadastro */}
        <TouchableOpacity
          style={[styles.primaryButton, (loading || registrationSubmitted) && styles.buttonDisabled]}
          onPress={handleSignUp}
          disabled={loading || registrationSubmitted}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Concluir Cadastro</Text>
          )}
        </TouchableOpacity>

        {/* Link para Login */}
        <View style={styles.footerLinkContainer}>
          <Text style={styles.footerText}>Já tem uma conta? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Fazer Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      {Platform.OS === 'web' && (
        <Modal
          visible={dialog !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setDialog(null)}
        >
          <View style={styles.dialogOverlay}>
            <View style={styles.dialogCard} accessibilityViewIsModal>
              <Text style={styles.dialogTitle} accessibilityRole="header">
                {dialog?.title}
              </Text>
              <ScrollView style={styles.dialogBody}>
                <Text style={styles.dialogMessage}>{dialog?.message}</Text>
              </ScrollView>
              <TouchableOpacity
                style={styles.dialogButton}
                onPress={() => setDialog(null)}
                accessibilityRole="button"
                accessibilityLabel="OK, fechar mensagem"
              >
                <Text style={styles.dialogButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dialogOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
  },
  dialogTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    color: '#333333',
    marginBottom: 12,
  },
  dialogBody: {
    flexGrow: 0,
    flexShrink: 1,
  },
  dialogMessage: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: '#4F4F4F',
  },
  dialogButton: {
    alignSelf: 'flex-end',
    marginTop: 16,
    minWidth: 64,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialogButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#1E88E5',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F5F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: '#333333',
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 12,
  },
  title: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 24,
    color: '#1E88E5',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#4F4F4F',
    lineHeight: 22,
    marginBottom: 24,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#333333',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#333333',
  },
  preferencesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  preferencesText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#2E7D32',
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#43A047', // Verde Sustentável para cadastro positivo
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  buttonDisabled: {
    backgroundColor: '#A5D6A7',
  },
  primaryButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  footerLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#666666',
  },
  footerLink: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#1E88E5',
  },
});
