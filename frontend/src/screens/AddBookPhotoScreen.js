import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
  LogBox,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../services/supabase';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { AppHeader, AppIcon, PaperCard, AppButton, StatusBadge } from '../components/ui';

LogBox.ignoreLogs(["Response.blob() is using React Native's Blob"]);

export default function AddBookPhotoScreen({ navigation }) {
  const [photos, setPhotos] = useState([
    { id: 'cover', label: '1. Capa', desc: 'Frente do livro com boa iluminação', uri: null },
    { id: 'spine', label: '2. Lombada', desc: 'Lateral mostrando a conservação', uri: null },
    { id: 'back', label: '3. Contracapa', desc: 'Parte de trás e código ISBN', uri: null },
  ]);
  const [uploading, setUploading] = useState(false);
  const [uploadStepText, setUploadStepText] = useState('');

  const requestPermissions = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    const mediaPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return cameraPerm.granted && mediaPerm.granted;
  };

  const handleSelectPhoto = async (index) => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert('Permissão Negada', 'É necessário permitir acesso à câmera e galeria.');
      return;
    }

    Alert.alert(
      'Adicionar Foto',
      `Escolha a origem da foto para a ${photos[index].label}`,
      [
        { text: 'Câmera', onPress: () => launchPicker(index, 'camera') },
        { text: 'Galeria', onPress: () => launchPicker(index, 'gallery') },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const launchPicker = async (index, type) => {
    const options = {
      mediaTypes: ['images'],
      quality: 0.5,
      allowsEditing: true,
      aspect: [3, 4],
    };

    let result;
    if (type === 'camera') {
      result = await ImagePicker.launchCameraAsync(options);
    } else {
      result = await ImagePicker.launchImageLibraryAsync(options);
    }

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const newPhotos = [...photos];
      newPhotos[index].uri = result.assets[0].uri;
      setPhotos(newPhotos);
    }
  };

  const handleContinue = async () => {
    if (photos.some((p) => !p.uri)) {
      Alert.alert(
        'Fotos Incompletas',
        'Por favor, adicione as 3 fotos (Capa, Lombada e Contracapa) para continuar.'
      );
      return;
    }

    setUploading(true);
    setUploadStepText('Enviando fotos das 3 faces...');
    const uploadedUrls = [];

    try {
      for (let i = 0; i < photos.length; i++) {
        setUploadStepText(`Enviando foto ${i + 1} de 3...`);
        const filename = `cover_${Date.now()}_${i}.jpg`;
        const base64 = await FileSystem.readAsStringAsync(photos[i].uri, { encoding: 'base64' });

        const { error } = await supabase.storage
          .from('book-covers')
          .upload(filename, decode(base64), { contentType: 'image/jpeg' });

        if (error) throw error;

        const { data: urlData } = supabase.storage.from('book-covers').getPublicUrl(filename);
        if (urlData?.publicUrl) {
          uploadedUrls.push(urlData.publicUrl);
        }
      }
    } catch (err) {
      console.log('Upload error:', err);
      Alert.alert('Erro no Upload', 'Não foi possível enviar as fotos. Tente novamente.');
      setUploading(false);
      return;
    }

    setUploading(false);
    const finalCoverString = uploadedUrls.join(',');

    navigation.navigate('AddListingDetails', {
      coverUrl: finalCoverString,
      fotosUrls: uploadedUrls,
    });
  };

  const filledCount = photos.filter((p) => p.uri).length;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppHeader
        title="Fotos do Livro"
        subtitle="Passo 1 de 2"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PaperCard variant="tintBlue" padding={SPACING.md} style={styles.introCard}>
          <View style={styles.introTop}>
            <Text style={styles.title}>Mostre os detalhes do exemplar</Text>
            <StatusBadge
              label={`${filledCount}/3 fotos`}
              tone={filledCount === 3 ? 'secondary' : 'primary'}
            />
          </View>
          <Text style={styles.subtitle}>
            Fotos reais de todos os ângulos aumentam a confiança e permitem a avaliação automática de conservação.
          </Text>
        </PaperCard>

        {photos.map((item, index) => (
          <Pressable
            key={item.id}
            style={({ pressed }) => [
              styles.photoSlot,
              item.uri && styles.photoSlotFilled,
              pressed && { opacity: 0.88 },
            ]}
            onPress={() => handleSelectPhoto(index)}
            accessibilityRole="button"
            accessibilityLabel={`Selecionar foto ${item.label}`}
          >
            {item.uri ? (
              <Image source={{ uri: item.uri }} style={styles.photoPreview} resizeMode="cover" />
            ) : (
              <View style={styles.photoPlaceholder}>
                <AppIcon name="camera-outline" size={26} color={COLORS.primary} />
              </View>
            )}

            <View style={styles.photoInfo}>
              <Text style={styles.photoLabel}>{item.label}</Text>
              <Text style={styles.photoDesc}>{item.desc}</Text>
            </View>

            <View style={[styles.slotActionIcon, item.uri && styles.slotActionDone]}>
              <AppIcon
                name={item.uri ? 'checkmark' : 'add'}
                size={20}
                color={item.uri ? COLORS.secondary : COLORS.primary}
              />
            </View>
          </Pressable>
        ))}

        <AppButton
          title={uploading ? uploadStepText || 'Enviando fotos...' : 'Avançar para Detalhes'}
          iconRight="arrow-forward"
          onPress={handleContinue}
          loading={uploading}
          disabled={photos.some((p) => !p.uri)}
          style={{ marginTop: SPACING.sm }}
        />
      </ScrollView>

      {uploading ? (
        <View style={styles.loadingOverlay}>
          <PaperCard variant="elevated" padding={SPACING.xl} style={styles.loadingCard}>
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginBottom: 14 }} />
            <View style={styles.loadingTitleRow}>
              <AppIcon name="cloud-upload-outline" size={20} color={COLORS.primary} />
              <Text style={styles.loadingTitle}>Salvando Fotos...</Text>
            </View>
            <Text style={styles.loadingSubtitle}>
              {uploadStepText || 'Enviando imagens para o servidor'}
            </Text>
          </PaperCard>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: SPACING.md, paddingBottom: 40, paddingTop: SPACING.xs, gap: 12 },
  introCard: { marginBottom: 4 },
  introTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  title: { fontFamily: FONTS.display, fontSize: 18, color: COLORS.text, flex: 1 },
  subtitle: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.subtitle, lineHeight: 20 },
  photoSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.paper,
  },
  photoSlotFilled: {
    borderColor: '#BEE3C9',
  },
  photoPreview: {
    width: 68,
    height: 90,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceMuted,
  },
  photoPlaceholder: {
    width: 68,
    height: 90,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#C6DCFA',
    borderStyle: 'dashed',
  },
  photoInfo: { flex: 1, marginLeft: 14, paddingRight: 8 },
  photoLabel: { fontFamily: FONTS.title, fontSize: 15, color: COLORS.text, marginBottom: 3 },
  photoDesc: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.subtitle, lineHeight: 17 },
  slotActionIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotActionDone: {
    backgroundColor: COLORS.secondaryLight,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.scrim,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 999,
  },
  loadingCard: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  loadingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  loadingTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: COLORS.text,
  },
  loadingSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.subtitle,
    textAlign: 'center',
    lineHeight: 19,
  },
});
