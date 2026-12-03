import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useStore } from '../store/AppStore';
import { palette } from '../theme';
import { Button, Icon, Txt } from './ui';

/** Linha com a anotação do exercício; toque para editar. */
export function ExerciseNote({ exerciseId, name, compact }: { exerciseId: string; name: string; compact?: boolean }) {
  const { notes, setNote } = useStore();
  const note = notes[exerciseId];
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');

  const edit = () => {
    setText(note ?? '');
    setOpen(true);
  };

  return (
    <>
      <Pressable onPress={edit} style={[styles.row, !note && compact && { alignSelf: 'flex-start' }]} hitSlop={6}>
        <Icon name={note ? 'document-text' : 'create-outline'} size={15} color={note ? palette.warn : palette.muted} />
        <Text style={[styles.text, !note && { color: palette.muted }]} numberOfLines={compact ? 2 : undefined}>
          {note ?? (compact ? 'Anotar' : 'Adicionar anotação (ajuste do banco, pegada, cuidados...)')}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.bg}>
          <View style={styles.dialog}>
            <Txt variant="h3">Anotação · {name}</Txt>
            <Txt variant="small">Aparece sempre que este exercício estiver no treino.</Txt>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Ex.: banco na posição 4, pegada fechada, cuidado com o ombro"
              placeholderTextColor={palette.faint}
              multiline
              autoFocus
              style={styles.input}
            />
            <Button
              label="Salvar"
              icon="checkmark"
              onPress={() => {
                setNote(exerciseId, text);
                setOpen(false);
              }}
            />
            {note ? (
              <Button
                label="Apagar anotação"
                variant="ghost"
                size="md"
                onPress={() => {
                  setNote(exerciseId, '');
                  setOpen(false);
                }}
              />
            ) : null}
            <Button label="Cancelar" variant="secondary" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  text: { flex: 1, color: palette.text, fontSize: 13, fontWeight: '600' },
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  dialog: { backgroundColor: palette.surface, borderRadius: 24, padding: 20, gap: 12, borderWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 400, alignSelf: 'center' },
  input: {
    minHeight: 90,
    borderRadius: 14,
    backgroundColor: palette.surface2,
    color: palette.text,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null),
  },
});
