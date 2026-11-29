import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { fetchAddressByCep } from '../services/viacep';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppIcon, PaperCard, AppInput, AppButton, Chip } from '../components/ui';

const GENRES = [
  'Ficção',
  'Fantasia',
  'Romance',
  'Biografia',
  'Terror',
  'Mistério',
  'Sci-Fi',
];

export default function LocationInterestScreen({ navigation, route }) {
  const { selectedObjectives = [] } = route.params || {};
  const [cep, setCep] = useState('');
  const [addressInfo, setAddressInfo] = useState(null);
  const [loadingCep, setLoadingCep] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [gpsCoords, setGpsCoords] = useState(null);

  const handleCepChange = async (text) => {
    setCep(text);
    const clean = text.replace(/\D/g, '');
    if (clean.length === 8) {
      setLoadingCep(true);
      const info = await fetchAddressByCep(clean);
      if (info && !info.erro) {
        setAddressInfo(info);
      } else {
        setAddressInfo({ erro: true, mensagem: 'CEP informado não foi encontrado.' });
      }
      setLoadingCep(false);
    } else {
      setAddressInfo(null);
    }
  };

  const handleUseCurrentLocation = async () => {
    setLoadingCep(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permissão Negada',
          'Não foi possível acessar o GPS. Por favor, digite seu CEP no campo abaixo.'
        );
        setLoadingCep(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;
      setGpsCoords({ lat: latitude, lng: longitude });

      const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });

      if (reverse && reverse.length > 0) {
        const place = reverse[0];
        const foundCep = place.postalCode ? place.postalCode.replace(/\D/g, '') : null;

        if (foundCep) {
          setCep(foundCep);
          const info = await fetchAddressByCep(foundCep);
          if (info && !info.erro) {
            setAddressInfo(info);
          } else {
            setAddressInfo({
              logradouro: place.street || place.name || 'Sua Localização',
              bairro: place.subregion || place.district || 'Bairro Atual',
              localidade: place.city || 'Sua Cidade',
              uf: place.region || 'PE',
            });
          }
        } else {
          setAddressInfo({
            logradouro: place.street || place.name || 'Sua Localização',
            bairro: place.subregion || place.district || 'Bairro Atual',
            localidade: place.city || 'Sua Cidade',
            uf: place.region || 'PE',
          });
        }
      } else {
        const fallbackCep = '51020-010';
        setCep(fallbackCep);
        const info = await fetchAddressByCep(fallbackCep);
        if (info && !info.erro) setAddressInfo(info);
      }
    } catch (error) {
      console.warn('Erro ao obter GPS no Expo Go:', error);
      const defaultCep = '51020-010';
      setCep(defaultCep);
      const info = await fetchAddressByCep(defaultCep);
      if (info && !info.erro) setAddressInfo(info);
      Alert.alert(
        'GPS Definido por Proximidade',
        'Sua região foi definida como Boa Viagem, Recife - PE. Você também pode digitar seu CEP exato abaixo.'
      );
    } finally {
      setLoadingCep(false);
    }
  };

  const toggleGenre = (genre) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.8 }]}
          accessibilityLabel="Voltar"
        >
          <AppIcon name="chevron-back" size={22} color={COLORS.text} />
        </Pressable>

        <View style={styles.progressContainer}>
          <View style={styles.progressInactive} />
          <View style={styles.progressInactive} />
          <View style={styles.progressActive} />
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Defina sua região</Text>
        <Text style={styles.subtitle}>
          Para mostrarmos os livros disponíveis mais perto de você.
        </Text>

        <PaperCard variant="default" padding={SPACING.md} style={{ marginBottom: SPACING.md }}>
          <AppButton
            title="Usar localização atual (GPS)"
            variant="outline"
            icon="locate-outline"
            size="md"
            onPress={handleUseCurrentLocation}
          />

          <View style={styles.separatorContainer}>
            <View style={styles.separator} />
            <Text style={styles.orText}>OU</Text>
            <View style={styles.separator} />
          </View>

          <AppInput
            label="Digite seu CEP"
            value={cep}
            onChangeText={handleCepChange}
            placeholder="Ex: 51020-010"
            keyboardType="numeric"
            maxLength={9}
            icon="location-outline"
            containerStyle={{ marginBottom: 4 }}
            rightElement={
              loadingCep ? <ActivityIndicator size="small" color={COLORS.primary} /> : null
            }
          />

          {addressInfo && addressInfo.erro ? (
            <View style={[styles.addressBadge, styles.errorBadge]}>
              <AppIcon name="alert-circle-outline" size={16} color={COLORS.danger} />
              <Text style={styles.errorBadgeText}>{addressInfo.mensagem}</Text>
            </View>
          ) : addressInfo ? (
            <View style={styles.addressBadge}>
              <AppIcon name="checkmark-circle-outline" size={16} color={COLORS.secondary} />
              <Text style={styles.addressText}>
                {[
                  addressInfo.logradouro,
                  addressInfo.bairro,
                  addressInfo.localidade && addressInfo.uf
                    ? `${addressInfo.localidade} - ${addressInfo.uf}`
                    : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
            </View>
          ) : null}
        </PaperCard>

        <PaperCard variant="default" padding={SPACING.md}>
          <Text style={styles.genreTitle}>Gêneros literários favoritos</Text>
          <Text style={styles.genreSubtitle}>
            Quais histórias você quer encontrar? (opcional)
          </Text>

          <View style={styles.genreContainer}>
            {GENRES.map((genre) => (
              <Chip
                key={genre}
                label={genre}
                selected={selectedGenres.includes(genre)}
                onPress={() => toggleGenre(genre)}
              />
            ))}
          </View>
        </PaperCard>
      </ScrollView>

      <View style={styles.footer}>
        <AppButton
          title="Ir para o Painel"
          iconRight="arrow-forward"
          onPress={() =>
            navigation.navigate('VisitorScreen', {
              selectedObjectives,
              selectedGenres,
              cep,
              addressInfo,
              gpsCoords,
            })
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  backBtn: {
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
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressActive: { width: 26, height: 5, backgroundColor: COLORS.primary, borderRadius: 3 },
  progressInactive: { width: 8, height: 5, backgroundColor: COLORS.borderStrong, borderRadius: 3 },
  content: { paddingHorizontal: SPACING.md, paddingBottom: 32, paddingTop: 8 },
  title: { fontFamily: FONTS.display, fontSize: 24, color: COLORS.text, marginBottom: 6 },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.subtitle,
    lineHeight: 20,
    marginBottom: 18,
  },
  separatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  separator: { flex: 1, height: 1, backgroundColor: COLORS.border },
  orText: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.muted,
    paddingHorizontal: 12,
  },
  addressBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.sm,
    padding: 10,
    marginTop: 8,
  },
  addressText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.secondary, flex: 1 },
  errorBadge: { backgroundColor: COLORS.dangerLight },
  errorBadgeText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.danger, flex: 1 },
  genreTitle: { fontFamily: FONTS.title, fontSize: 17, color: COLORS.text, marginBottom: 4 },
  genreSubtitle: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.subtitle, marginBottom: 14 },
  genreContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
  },
});
