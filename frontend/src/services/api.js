import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;
// Sem .env só o modo web tem um padrão seguro (localhost). No celular é preciso o IP da máquina.
const API_BASE_URL = ENV_API_URL || (Platform.OS === 'web' ? 'http://localhost:8000' : undefined);

if (!API_BASE_URL) {
  console.error(
    '[GiraLivro] EXPO_PUBLIC_API_URL não definida em frontend/.env. ' +
      'Use http://SEU_IP:8000 e reinicie com "npx expo start -c".'
  );
}

const API_KEY = process.env.EXPO_PUBLIC_API_KEY;

if (!API_KEY) {
  console.warn(
    '[GiraLivro] EXPO_PUBLIC_API_KEY não definida em frontend/.env. ' +
      'Rotas protegidas do backend podem responder 403.'
  );
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    ...(API_KEY ? { 'X-API-Key': API_KEY } : {}),
  },
});

// Interceptor para injetar o token JWT do AsyncStorage em requisições privadas
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('@giralivro:token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.warn('Erro ao carregar token do AsyncStorage:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
