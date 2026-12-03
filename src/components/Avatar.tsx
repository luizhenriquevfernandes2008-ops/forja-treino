import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { persistPhoto, removePhoto } from '../lib/photos';
import { useStore, useTheme } from '../store/AppStore';
import { palette } from '../theme';
import { Button, Txt } from './ui';

/** Foto de perfil (ou o emoji, se não houver foto) com anel na cor de destaque. */
export function Avatar({ size = 50, ring = 2, emoji, photo }: { size?: number; ring?: number; emoji?: string; photo?: string }) {
  const t = useTheme();
  const { profile } = useStore();
  const uri = photo ?? profile?.photoUri;
  const em = emoji ?? profile?.avatar ?? '💪';
  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size / 2, borderWidth: ring, borderColor: t.accent, backgroundColor: t.surface2 }]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size - ring * 2, height: size - ring * 2, borderRadius: size / 2 }} contentFit="cover" />
      ) : (
        <Text style={{ fontSize: size * 0.46 }}>{em}</Text>
      )}
    </View>
  );
}

/** Escolher foto de perfil: galeria, câmera ou voltar para o emoji. */
export function ProfilePhotoSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { profile, updateProfile } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (source: 'camera' | 'library') => {
    setError('');
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Sem permissão para usar a câmera.');
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] };
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]) return;
      setBusy(true);
      const uri = await persistPhoto(res.assets[0].uri, `perfil-${Date.now()}`);
      if (profile?.photoUri) removePhoto(profile.photoUri);
      updateProfile({ photoUri: uri });
      onClose();
    } catch {
      setError('Não foi possível usar essa foto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Avatar size={96} ring={3} />
          <Txt variant="h2">Foto de perfil</Txt>
        </View>
        <Button label={busy ? 'Salvando...' : 'Escolher da galeria'} icon="images" onPress={() => pick('library')} disabled={busy} />
        {Platform.OS !== 'web' && <Button label="Tirar foto" icon="camera" variant="secondary" onPress={() => pick('camera')} disabled={busy} />}
        {profile?.photoUri ? (
          <Button
            label="Remover foto (usar emoji)"
            icon="happy"
            variant="ghost"
            onPress={() => {
              removePhoto(profile.photoUri!);
              updateProfile({ photoUri: undefined });
              onClose();
            }}
          />
        ) : null}
        {error ? (
          <Txt variant="small" style={{ color: palette.warn, textAlign: 'center' }}>
            {error}
          </Txt>
        ) : null}
        <Txt variant="small" style={{ textAlign: 'center' }}>
          A foto fica só neste aparelho.
        </Txt>
        <Button label="Fechar" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 10, borderTopWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 440, alignSelf: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: palette.surface3, alignSelf: 'center', marginBottom: 6 },
});
