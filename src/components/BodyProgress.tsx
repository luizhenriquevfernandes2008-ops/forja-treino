import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '../lib/dates';
import { persistPhoto } from '../lib/photos';
import { useStore, useTheme } from '../store/AppStore';
import { palette, radius } from '../theme';
import type { MeasureEntry, ProgressPhoto } from '../types';
import { NumberField } from './NumberField';
import { Button, Card, Icon, SectionHeader, Txt } from './ui';

type MeasureKey = Exclude<keyof MeasureEntry, 'date'>;
const MEASURES: { key: MeasureKey; label: string; icon: string }[] = [
  { key: 'waist', label: 'Cintura', icon: '⭕' },
  { key: 'hip', label: 'Quadril', icon: '🍑' },
  { key: 'chest', label: 'Peito', icon: '🫁' },
  { key: 'arm', label: 'Braço', icon: '💪' },
  { key: 'thigh', label: 'Coxa', icon: '🦵' },
];

function latestOf(list: MeasureEntry[], key: MeasureKey) {
  for (let i = list.length - 1; i >= 0; i--) if (list[i][key]) return list[i][key]!;
  return undefined;
}
function firstOf(list: MeasureEntry[], key: MeasureKey) {
  return list.find((m) => m[key])?.[key];
}

export function MeasuresSection() {
  const { measures, addMeasure, deleteMeasure } = useStore();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<MeasureKey, number>>({ waist: 0, hip: 0, chest: 0, arm: 0, thigh: 0 });

  const start = () => {
    // começa com as últimas medidas para só ajustar o que mudou
    setDraft({
      waist: latestOf(measures, 'waist') ?? 0,
      hip: latestOf(measures, 'hip') ?? 0,
      chest: latestOf(measures, 'chest') ?? 0,
      arm: latestOf(measures, 'arm') ?? 0,
      thigh: latestOf(measures, 'thigh') ?? 0,
    });
    setOpen(true);
  };
  const save = () => {
    const entry: Omit<MeasureEntry, 'date'> = {};
    MEASURES.forEach(({ key }) => {
      if (draft[key] > 0) entry[key] = draft[key];
    });
    if (Object.keys(entry).length) addMeasure(entry);
    setOpen(false);
  };
  const last = measures[measures.length - 1];

  return (
    <>
      <SectionHeader title="Medidas" action={measures.length ? 'Registrar' : undefined} onAction={start} />
      {measures.length ? (
        <Card style={{ gap: 12 }}>
          <View style={styles.grid}>
            {MEASURES.map(({ key, label, icon }) => {
              const now = latestOf(measures, key);
              const first = firstOf(measures, key);
              const diff = now && first ? Math.round((now - first) * 10) / 10 : 0;
              return (
                <View key={key} style={styles.measure}>
                  <Text style={styles.measureLabel}>
                    {icon} {label}
                  </Text>
                  <Text style={styles.measureValue}>{now ? `${now}` : '—'}<Text style={styles.measureUnit}>{now ? ' cm' : ''}</Text></Text>
                  {diff !== 0 ? (
                    <Text style={[styles.measureDiff, { color: palette.muted }]}>
                      {diff > 0 ? '▲' : '▼'} {Math.abs(diff)} cm
                    </Text>
                  ) : (
                    <Text style={styles.measureDiff}> </Text>
                  )}
                </View>
              );
            })}
          </View>
          {last && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt variant="small">
                Última: {formatDate(last.date)} · {measures.length} registro{measures.length > 1 ? 's' : ''}
              </Txt>
              <Pressable onPress={() => deleteMeasure(last.date)} hitSlop={8}>
                <Text style={{ color: palette.faint, fontWeight: '700', fontSize: 12 }}>Apagar última</Text>
              </Pressable>
            </View>
          )}
        </Card>
      ) : (
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 22 }}>
          <Text style={{ fontSize: 28 }}>📏</Text>
          <Txt variant="small" style={{ textAlign: 'center' }}>
            A balança não conta tudo. Meça cintura, braço e coxa a cada 2–4 semanas para ver a mudança no corpo.
          </Txt>
          <Button label="Registrar medidas" size="md" icon="add" onPress={start} />
        </Card>
      )}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Txt variant="h2">Registrar medidas</Txt>
          <Txt variant="small">Use fita métrica, sempre no mesmo ponto e de manhã. Deixe 0 no que não quiser medir.</Txt>
          <ScrollView style={{ maxHeight: 440 }} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
            {MEASURES.map(({ key, label, icon }) => (
              <NumberField
                key={key}
                label={`${icon} ${label}`}
                value={draft[key]}
                onChange={(v) => setDraft((d) => ({ ...d, [key]: v }))}
                step={0.5}
                min={0}
                max={250}
                unit="cm"
                decimals={1}
              />
            ))}
          </ScrollView>
          <Button label="Salvar" icon="checkmark" onPress={save} />
          <Button label="Cancelar" variant="secondary" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}

export function PhotosSection() {
  const t = useTheme();
  const { photos, addPhoto, deletePhoto } = useStore();
  const [viewing, setViewing] = useState<ProgressPhoto | null>(null);
  const [compare, setCompare] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (source: 'camera' | 'library') => {
    setError('');
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Sem permissão para usar a câmera.');
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [3, 4] };
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]) return;
      setBusy(true);
      const id = `${Date.now()}`;
      const uri = await persistPhoto(res.assets[0].uri, id);
      addPhoto({ id, date: new Date().toISOString(), uri });
    } catch {
      setError('Não foi possível salvar a foto.');
    } finally {
      setBusy(false);
    }
  };

  const first = photos[0];
  const close = () => {
    setViewing(null);
    setCompare(false);
    setConfirmDel(false);
  };

  return (
    <>
      <SectionHeader title="Fotos de evolução" />
      <Card style={{ gap: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {[...photos].reverse().map((p) => (
            <Pressable key={p.id} onPress={() => setViewing(p)} style={{ gap: 4 }}>
              <Image source={{ uri: p.uri }} style={styles.thumb} contentFit="cover" />
              <Text style={styles.thumbDate}>{formatDate(p.date)}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => add('library')} style={[styles.thumb, styles.addTile, { borderColor: t.accent }]} disabled={busy}>
            <Icon name={busy ? 'hourglass' : 'images'} size={24} color={t.accent} />
            <Text style={[styles.addText, { color: t.accent }]}>{busy ? 'Salvando' : 'Galeria'}</Text>
          </Pressable>
          {Platform.OS !== 'web' && (
            <Pressable onPress={() => add('camera')} style={[styles.thumb, styles.addTile, { borderColor: t.accent }]} disabled={busy}>
              <Icon name="camera" size={24} color={t.accent} />
              <Text style={[styles.addText, { color: t.accent }]}>Câmera</Text>
            </Pressable>
          )}
        </ScrollView>
        {error ? (
          <Txt variant="small" style={{ color: palette.warn }}>
            {error}
          </Txt>
        ) : null}
        <Txt variant="small">
          {photos.length
            ? 'Toque numa foto para ver em tela cheia ou comparar com a primeira.'
            : 'Tire uma foto de frente, de lado e de costas a cada 4 semanas, com a mesma luz e roupa. As fotos ficam só neste aparelho.'}
        </Txt>
      </Card>

      <Modal visible={!!viewing} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.viewerBg}>
          {viewing && (
            <View style={styles.viewer}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt variant="h3">{compare && first ? 'Antes × Depois' : formatDate(viewing.date)}</Txt>
                <Pressable onPress={close} hitSlop={10}>
                  <Icon name="close" size={24} color={palette.text} />
                </Pressable>
              </View>
              {compare && first && first.id !== viewing.id ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[first, viewing].map((p) => (
                    <View key={p.id} style={{ flex: 1, gap: 4 }}>
                      <Image source={{ uri: p.uri }} style={styles.compareImg} contentFit="cover" />
                      <Text style={[styles.thumbDate, { textAlign: 'center' }]}>{formatDate(p.date)}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Image source={{ uri: viewing.uri }} style={styles.fullImg} contentFit="contain" />
              )}
              {first && first.id !== viewing.id && (
                <Button label={compare ? 'Ver só esta' : 'Comparar com a primeira'} icon="git-compare" variant="secondary" size="md" onPress={() => setCompare((c) => !c)} />
              )}
              {confirmDel ? (
                <Button
                  label="Confirmar: apagar foto"
                  variant="danger"
                  size="md"
                  onPress={() => {
                    deletePhoto(viewing.id);
                    close();
                  }}
                />
              ) : (
                <Button label="Apagar foto" icon="trash" variant="ghost" size="md" onPress={() => setConfirmDel(true)} />
              )}
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  measure: { width: '31%', flexGrow: 1, backgroundColor: palette.surface2, borderRadius: radius.md, padding: 10, gap: 2 },
  measureLabel: { color: palette.muted, fontSize: 12, fontWeight: '700' },
  measureValue: { color: palette.text, fontSize: 20, fontWeight: '900' },
  measureUnit: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  measureDiff: { fontSize: 11, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 8, borderTopWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 440, alignSelf: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: palette.surface3, alignSelf: 'center', marginBottom: 8 },
  thumb: { width: 84, height: 112, borderRadius: 14, backgroundColor: palette.surface2 },
  thumbDate: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  addTile: { alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed' },
  addText: { fontSize: 12, fontWeight: '800' },
  viewerBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: 16 },
  viewer: { gap: 12, width: '100%', maxWidth: 440, alignSelf: 'center' },
  fullImg: { width: '100%', aspectRatio: 3 / 4, borderRadius: 18, backgroundColor: palette.surface },
  compareImg: { width: '100%', aspectRatio: 3 / 4, borderRadius: 14, backgroundColor: palette.surface },
});
