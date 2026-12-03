import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar, ProfilePhotoSheet } from '../../components/Avatar';
import { ThemeEditor } from '../../components/ThemeEditor';
import { Button, Card, Chip, Icon, Screen, SectionHeader, Txt } from '../../components/ui';
import { BODY_TYPES, DIET_FOCUS, GOALS, INJURIES, LEVELS, LOCATIONS, WEEKDAYS, labelOf } from '../../data/options';
import { ensurePermission, notifySupported } from '../../lib/notify';
import { removePhoto } from '../../lib/photos';
import { bmi, bmiLabel, dailyTargets } from '../../lib/nutrition';
import { useStore, useTheme } from '../../store/AppStore';
import { AVATARS, alpha, palette, radius } from '../../theme';

const REMINDER_HOURS = [6, 7, 8, 12, 17, 18, 19, 20, 21];

function Row({ icon, label, value, onPress }: { icon: string; label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={18} color={palette.text} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
      {onPress ? <Icon name="chevron-forward" size={16} color={palette.faint} /> : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const t = useTheme();
  const { profile, plan, history, updateProfile, regeneratePlan, resetAll } = useStore();
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState(profile?.name ?? '');
  const [confirmReset, setConfirmReset] = useState(false);
  const [reminderMsg, setReminderMsg] = useState('');
  const [photoSheet, setPhotoSheet] = useState(false);

  if (!profile) return null;
  const reminder = profile.reminder ?? { enabled: false, hour: 18, minute: 0 };
  const toggleReminder = async () => {
    if (reminder.enabled) {
      updateProfile({ reminder: { ...reminder, enabled: false } });
      setReminderMsg('');
      return;
    }
    if (!notifySupported) {
      setReminderMsg('Lembretes funcionam no celular (app Expo Go). No navegador não dá para agendar notificações.');
      return;
    }
    const ok = await ensurePermission();
    if (!ok) {
      setReminderMsg('Permissão de notificações negada. Ative nas configurações do celular.');
      return;
    }
    setReminderMsg('');
    updateProfile({ reminder: { ...reminder, enabled: true } });
  };
  const targets = dailyTargets(profile);
  const imc = bmi(profile.weight, profile.height);
  const editAll = () => router.push('/onboarding?edit=1');

  return (
    <Screen>
      {/* cartão do perfil */}
      <View style={[styles.hero, { borderColor: alpha(t.accent, 0.4) }]}>
        <LinearGradient colors={[alpha(t.accent, 0.18), alpha(t.accent, 0)]} style={styles.heroGlow} />
        <Pressable onPress={() => setPhotoSheet(true)} style={{ marginBottom: 4 }}>
          <Avatar size={104} ring={3} />
          <View style={[styles.camBadge, { backgroundColor: t.accent }]}>
            <Icon name="camera" size={16} color={t.onAccent} />
          </View>
        </Pressable>
        {editName ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput value={name} onChangeText={setName} autoFocus style={styles.nameInput} onSubmitEditing={() => (updateProfile({ name: name.trim() || profile.name }), setEditName(false))} />
            <Pressable onPress={() => (updateProfile({ name: name.trim() || profile.name }), setEditName(false))}>
              <Icon name="checkmark-circle" size={30} color={t.accent} />
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setEditName(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt variant="h1">{profile.name}</Txt>
            <Icon name="pencil" size={16} color={palette.muted} />
          </Pressable>
        )}
        <Txt variant="small">
          {labelOf(GOALS, profile.goal)} · {labelOf(LEVELS, profile.level)} · {history.length} treinos
        </Txt>
        <View style={styles.statsRow}>
          {[
            ['Peso', `${profile.weight}`, 'kg'],
            ['Altura', `${profile.height}`, 'cm'],
            ['Idade', `${profile.age}`, 'anos'],
            ['IMC', `${imc}`, ''],
          ].map(([l, v, u]) => (
            <View key={l} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={styles.statValue}>
                {v}
                <Text style={styles.statUnit}> {u}</Text>
              </Text>
              <Text style={styles.statLabel}>{l}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.statLabel, { marginTop: -4 }]}>{bmiLabel(imc)}</Text>
      </View>

      <SectionHeader title="Identidade visual" />
      <ThemeEditor />

      <SectionHeader title="Avatar" />
      <Card style={{ gap: 12 }}>
        <Button label={profile.photoUri ? 'Trocar foto de perfil' : 'Usar uma foto minha'} icon="camera" size="md" variant="secondary" onPress={() => setPhotoSheet(true)} />
        <Txt variant="small">{profile.photoUri ? 'Ou volte para um emoji:' : 'Ou escolha um emoji:'}</Txt>
        <View style={styles.wrap}>
          {AVATARS.map((a) => (
            <Pressable
              key={a}
              onPress={() => {
                if (profile.photoUri) removePhoto(profile.photoUri);
                updateProfile({ avatar: a, photoUri: undefined });
              }}
              style={[styles.avatarPick, !profile.photoUri && profile.avatar === a && { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.12) }]}
            >
              <Text style={{ fontSize: 22 }}>{a}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <SectionHeader title="Treino rápido" />
      <Card style={{ gap: 14 }}>
        <Txt variant="small">Descanso padrão</Txt>
        <View style={styles.wrap}>
          {[45, 60, 90, 120, 180].map((s) => (
            <Chip key={s} label={s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`} selected={profile.restSeconds === s} onPress={() => updateProfile({ restSeconds: s })} />
          ))}
        </View>
      </Card>

      <SectionHeader title="Lembretes" />
      <Card style={{ gap: 12 }}>
        <Pressable onPress={toggleReminder} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.rowIcon}>
            <Icon name="notifications" size={18} color={palette.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>Lembrar nos dias de treino</Text>
            <Txt variant="small">{profile.days.map((d) => WEEKDAYS[d]).join(', ')}</Txt>
          </View>
          <View style={[styles.toggle, reminder.enabled && { backgroundColor: t.accent }]}>
            <View style={[styles.knob, reminder.enabled && { alignSelf: 'flex-end' }]} />
          </View>
        </Pressable>
        {reminder.enabled && (
          <>
            <Txt variant="small">Horário</Txt>
            <View style={styles.wrap}>
              {REMINDER_HOURS.map((h) => (
                <Chip key={h} label={`${String(h).padStart(2, '0')}:00`} selected={reminder.hour === h} onPress={() => updateProfile({ reminder: { ...reminder, hour: h, minute: 0 } })} />
              ))}
            </View>
          </>
        )}
        {reminderMsg ? (
          <Txt variant="small" style={{ color: palette.warn }}>
            {reminderMsg}
          </Txt>
        ) : null}
        <Txt variant="small">O fim do descanso também avisa com vibração e, no celular, com notificação se o app estiver em segundo plano.</Txt>
      </Card>

      <SectionHeader title="Treino" action="Editar tudo" onAction={editAll} />
      <Card style={{ paddingVertical: 4 }}>
        <Row icon="flag" label="Objetivo" value={labelOf(GOALS, profile.goal)} onPress={editAll} />
        <Row icon="body" label="Corpo desejado" value={labelOf(BODY_TYPES, profile.bodyType)} onPress={editAll} />
        <Row icon="location" label="Local" value={labelOf(LOCATIONS, profile.location)} onPress={editAll} />
        <Row icon="calendar" label="Dias" value={profile.days.map((d) => WEEKDAYS[d]).join(', ')} onPress={editAll} />
        <Row icon="time" label="Duração" value={`${profile.sessionMinutes} min`} onPress={editAll} />
        <Row icon="medkit" label="Limitações" value={profile.injuries.length ? profile.injuries.map((i) => labelOf(INJURIES, i)).join(', ') : 'Nenhuma'} onPress={editAll} />
        <Row icon="grid" label="Divisão atual" value={plan?.split ?? '—'} />
      </Card>
      <Button label="Gerar plano novamente" icon="refresh" variant="secondary" onPress={regeneratePlan} />

      <SectionHeader title="Alimentação" />
      {profile.diet === 'nao' ? (
        <Card style={{ gap: 10 }}>
          <Txt variant="muted">Você optou por não acompanhar dieta.</Txt>
          <Button label="Ativar metas de alimentação" size="md" variant="secondary" onPress={() => updateProfile({ diet: 'comecar' })} />
        </Card>
      ) : (
        <Card style={{ gap: 12 }}>
          <View style={styles.wrap}>
            {DIET_FOCUS.map((d) => (
              <Chip key={d.id} label={d.label} selected={profile.dietFocus === d.id} onPress={() => updateProfile({ dietFocus: d.id })} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Txt variant="h1" color={t.accent}>
              {targets.kcal}
            </Txt>
            <Txt variant="muted">kcal/dia · gasto estimado {targets.tdee}</Txt>
          </View>
          <Txt variant="small">
            Proteína {targets.protein}g · Carbo {targets.carbs}g · Gordura {targets.fat}g · Água {targets.water}L
          </Txt>
          <Pressable onPress={() => updateProfile({ diet: 'nao' })}>
            <Text style={{ color: palette.muted, fontWeight: '700' }}>Desativar metas</Text>
          </Pressable>
        </Card>
      )}

      <SectionHeader title="Dados" />
      <Button label="Apagar todos os dados" icon="trash" variant="danger" onPress={() => setConfirmReset(true)} />
      <Txt variant="small" style={{ textAlign: 'center' }}>
        Forja · dados salvos apenas neste aparelho
      </Txt>

      <ProfilePhotoSheet visible={photoSheet} onClose={() => setPhotoSheet(false)} />

      <Modal visible={confirmReset} transparent animationType="fade" onRequestClose={() => setConfirmReset(false)}>
        <View style={styles.modalBg}>
          <View style={styles.dialog}>
            <Txt variant="h2">Apagar tudo?</Txt>
            <Txt variant="muted">Perfil, plano, histórico de treinos, medidas e fotos serão removidos deste aparelho. Não dá para desfazer.</Txt>
            <Button
              label="Apagar"
              variant="danger"
              onPress={() => {
                setConfirmReset(false);
                resetAll();
                router.replace('/onboarding');
              }}
            />
            <Button label="Cancelar" variant="secondary" onPress={() => setConfirmReset(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 8, padding: 20, borderRadius: radius.xl, borderWidth: 1, backgroundColor: palette.surface, overflow: 'hidden' },
  heroGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 160 },
  camBadge: { position: 'absolute', right: 2, bottom: 2, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: palette.surface },
  bigAvatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface2, marginBottom: 4 },
  nameInput: { color: palette.text, fontSize: 22, fontWeight: '800', borderBottomWidth: 2, borderBottomColor: palette.border, minWidth: 160, paddingVertical: 4 },
  statsRow: { flexDirection: 'row', width: '100%', marginTop: 10, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  statValue: { color: palette.text, fontSize: 20, fontWeight: '900' },
  statUnit: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  statLabel: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatarPick: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: palette.border, backgroundColor: palette.surface2 },
  swatch: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  swatchLabel: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: palette.surface2, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { color: palette.text, fontSize: 15, fontWeight: '600' },
  rowValue: { flex: 1, color: palette.muted, fontSize: 14, textAlign: 'right' },
  toggle: { width: 48, height: 28, borderRadius: 14, backgroundColor: palette.surface3, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: palette.text },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  dialog: { backgroundColor: palette.surface, borderRadius: 28, padding: 22, gap: 14, borderWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 400, alignSelf: 'center' },
});
