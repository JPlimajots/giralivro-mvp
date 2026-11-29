import React, { useState, useEffect, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './src/services/supabase';
import { COLORS } from './src/constants/theme';

// Fontes - carregadas na raiz para funcionar em TODAS as telas
import { useFonts, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';

// Screens
import WelcomeScreen from './src/screens/WelcomeScreen';
import ObjectiveScreen from './src/screens/ObjectiveScreen';
import VisitorShowcaseScreen from './src/screens/VisitorShowcaseScreen';
import LocationInterestScreen from './src/screens/LocationInterestScreen';
import VisitorScreen from './src/screens/VisitorScreen';
import LoginScreen from './src/screens/LoginScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import HomeScreen from './src/screens/HomeScreen';
import SearchScreen from './src/screens/SearchScreen';
import AddBookPhotoScreen from './src/screens/AddBookPhotoScreen';
import AddListingDetailsScreen from './src/screens/AddListingDetailsScreen';
import PublishSuccessScreen from './src/screens/PublishSuccessScreen';
import MyVirtualShelfScreen from './src/screens/MyVirtualShelfScreen';
import WishlistScreen from './src/screens/WishlistScreen';
import BookDetailsScreen from './src/screens/BookDetailsScreen';
import EditListingScreen from './src/screens/EditListingScreen';
import ChatListScreen from './src/screens/ChatListScreen';
import ChatConversationScreen from './src/screens/ChatConversationScreen';


const Stack = createNativeStackNavigator();

// Capturar antes de o cliente de autenticação remover os parâmetros do link.
const callbackUrl = typeof window !== 'undefined' ? new URL(window.location.href) : null;
const callbackHash = new URLSearchParams(callbackUrl?.hash.slice(1) || '');
const isRecoveryCallback = callbackUrl?.searchParams.get('recovery') === '1'
  || callbackHash.get('type') === 'recovery'
  || callbackHash.get('error_code') === 'otp_expired';
const hasRecoveryTokens = callbackHash.get('type') === 'recovery'
  && Boolean(callbackHash.get('access_token')) && !callbackHash.has('error');

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [userToken, setUserToken] = useState(null);
  const [recoveryStatus, setRecoveryStatus] = useState(isRecoveryCallback ? 'checking' : null);
  const [returnScreen, setReturnScreen] = useState('Welcome');
  const recoveryActive = useRef(isRecoveryCallback);

  let [fontsLoaded] = useFonts({
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    // Checar sessão real do Supabase
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (isRecoveryCallback) {
          setRecoveryStatus(current => current === 'ready' ? current
            : (!error && hasRecoveryTokens && session ? 'ready' : 'invalid'));
          if (typeof window !== 'undefined') {
            const cleanUrl = new URL(window.location.href);
            cleanUrl.hash = '';
            cleanUrl.searchParams.delete('recovery');
            window.history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search);
          }
          return;
        }
        if (session?.access_token) {
          setUserToken(session.access_token);
          await AsyncStorage.setItem('@giralivro:token', session.access_token);
        } else {
          // Se o Supabase estiver processando um redirecionamento OAuth na URL, aguarda o listener
          if (typeof window !== 'undefined' && (window.location?.hash?.includes('access_token') || window.location?.search?.includes('code'))) {
            console.log('OAuth URL callback detectada, aguardando processamento da sessão...');
            return;
          }
          setUserToken(null);
          await AsyncStorage.removeItem('@giralivro:token');
        }
      } catch (e) {
        if (isRecoveryCallback) setRecoveryStatus('invalid');
        console.warn('Erro ao checar sessão:', e);
        setUserToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    // Listener do Supabase para login/logout (incluindo OAuth como Google)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth event:', event, '| session:', !!session);

      if (event === 'PASSWORD_RECOVERY' && session) {
        recoveryActive.current = true;
        setRecoveryStatus('ready');
        setIsLoading(false);
        return;
      }
      // A sessão do link deve abrir a redefinição, não a página inicial.
      if (recoveryActive.current && event !== 'SIGNED_OUT') return;

      if (event === 'SIGNED_OUT' || !session) {
        setUserToken(null);
        await AsyncStorage.removeItem('@giralivro:token');
        setIsLoading(false);
      } else if (session?.access_token) {
        setUserToken(session.access_token);
        await AsyncStorage.setItem('@giralivro:token', session.access_token);
        setIsLoading(false);

        // Garantir que a linha do usuário exista no banco public.profiles se for login Social (Google)
        if (session.user) {
          try {
            const { data: existing } = await supabase
              .from('profiles')
              .select('id')
              .eq('id', session.user.id)
              .maybeSingle();

            if (!existing) {
              await supabase.from('profiles').insert({
                id: session.user.id,
                email: session.user.email,
                full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || 'Leitor(a)',
                zip_code: session.user.user_metadata?.cep || '',
              });
            }
          } catch (err) {
            console.log('Profile auto-create notice:', err);
          }
        }
      }
    });

    checkSession();

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  if (isLoading || !fontsLoaded) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {recoveryStatus ? (
          <Stack.Screen name="ResetPassword">
            {() => <ResetPasswordScreen status={recoveryStatus} onReturn={(screen) => {
              recoveryActive.current = false;
              setReturnScreen(screen);
              setUserToken(null);
              setRecoveryStatus(null);
            }} />}
          </Stack.Screen>
        ) : userToken == null ? (
          // Usuário Deslogado
          <Stack.Group navigationKey={returnScreen}>
            {returnScreen === 'Login' && <Stack.Screen name="RecoveryLogin" component={LoginScreen} />}
            {returnScreen === 'ForgotPassword' && <Stack.Screen name="RecoveryRetry" component={ForgotPasswordScreen} />}
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="ObjectiveScreen" component={ObjectiveScreen} />
            <Stack.Screen name="VisitorShowcaseScreen" component={VisitorShowcaseScreen} />
            <Stack.Screen name="LocationInterest" component={LocationInterestScreen} />
            <Stack.Screen name="VisitorScreen" component={VisitorScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </Stack.Group>
        ) : (
          // Usuário Logado
          <Stack.Group>
            <Stack.Screen name="HomeLogado" component={HomeScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Search" component={SearchScreen} />
            <Stack.Screen name="MyVirtualShelf" component={MyVirtualShelfScreen} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} />
            <Stack.Screen name="BookDetails" component={BookDetailsScreen} />
            <Stack.Screen name="AddBookPhoto" component={AddBookPhotoScreen} />
            <Stack.Screen name="AddListingDetails" component={AddListingDetailsScreen} />
            <Stack.Screen name="PublishSuccess" component={PublishSuccessScreen} />
            <Stack.Screen name="EditListing" component={EditListingScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ChatList" component={ChatListScreen} />
            <Stack.Screen name="ChatConversation" component={ChatConversationScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
    </SafeAreaProvider>
  );
}
