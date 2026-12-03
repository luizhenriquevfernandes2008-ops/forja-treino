import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { EXERCISES } from '../data/exercises';
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../data/options';
import { isAllowed } from '../lib/plan';
import { useTheme } from '../store/AppStore';
import { muscleColor, palette } from '../theme';
import type { Muscle, Profile } from '../types';
import { ExerciseThumb } from './ExerciseVisuals';
import { Button, Chip, Icon, Tag, Txt } from './ui';

const MUSCLES = Object.keys(MUSCLE_LABEL) as Muscle[];

/** Lista de exercícios para adicionar a um treino (filtra pelo local e limitações da pessoa). */
export function ExercisePicker({
  visible,
  profile,
  exclude,
  title = 'Adicionar exercício',
  onPick,
  onClose,
}: {
  visible: boolean;
  profile: Profile;
  exclude: string[];
  title?: string;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const list = EXERCISES.filter(
    (e) => !exclude.includes(e.id) && isAllowed(e, profile) && (!muscle || e.muscle === muscle) && (!q || norm(e.name).includes(norm(q))),
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Txt variant="h2">{title}</Txt>
        <View style={styles.search}>
          <Icon name="search" size={18} color={palette.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar exercício" placeholderTextColor={palette.faint} style={styles.input} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          <Chip label="Todos" selected={!muscle} onPress={() => setMuscle(null)} />
          {MUSCLES.map((m) => (
            <Chip key={m} label={MUSCLE_LABEL[m]} selected={muscle === m} onPress={() => setMuscle(m)} color={muscleColor[m]} />
          ))}
        </ScrollView>
        <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          {list.map((ex) => (
            <Pressable key={ex.id} onPress={() => onPick(ex.id)} style={styles.row}>
              <ExerciseThumb exercise={ex} size={42} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {ex.name}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Tag label={MUSCLE_LABEL[ex.muscle]} color={muscleColor[ex.muscle]} />
                  <Tag label={EQUIPMENT_LABEL[ex.equipment]} />
                </View>
              </View>
              <Icon name="add-circle" size={24} color={t.accent} />
            </Pressable>
          ))}
          {!list.length && <Txt variant="small">Nenhum exercício encontrado para seu local de treino.</Txt>}
        </ScrollView>
        <Button label="Fechar" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 8, borderTopWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 440, alignSelf: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: palette.surface3, alignSelf: 'center', marginBottom: 6 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.surface2, borderRadius: 14, paddingHorizontal: 12, height: 44 },
  input: { flex: 1, color: palette.text, fontSize: 15, ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 14, backgroundColor: palette.surface2 },
  name: { color: palette.text, fontSize: 15, fontWeight: '700' },
});
