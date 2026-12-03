import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { WEEKDAYS_LONG } from '../data/options';

export const notifySupported = true;

const CHANNEL = 'treino';

// No app aberto, o fim do descanso já vibra na tela; a notificação só aparece com o app em segundo plano.
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const rest = n.request.content.data?.kind === 'rest';
    return { shouldShowBanner: !rest, shouldShowList: !rest, shouldPlaySound: !rest, shouldSetBadge: false };
  },
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Treinos',
    // eslint-disable-next-line import/namespace -- exportado via `export *`, que o lint não acompanha (o tsc confirma)
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 300, 200, 300],
  });
}

export async function ensurePermission(): Promise<boolean> {
  try {
    await ensureChannel();
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

/** Nosso dia (0 = segunda) → dia do expo-notifications (1 = domingo). */
const toExpoWeekday = (wd: number) => ((wd + 1) % 7) + 1;

/** Refaz os lembretes semanais: um por dia de treino, no horário escolhido. */
export async function syncReminders(days: { weekday: number; title: string }[], reminder?: { enabled: boolean; hour: number; minute: number }) {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled.filter((n) => n.content.data?.kind === 'reminder').map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    if (!reminder?.enabled) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    for (const d of days) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Hoje tem treino 💪', body: `${WEEKDAYS_LONG[d.weekday]}: ${d.title}. Bora?`, data: { kind: 'reminder' } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: toExpoWeekday(d.weekday),
          hour: reminder.hour,
          minute: reminder.minute,
          channelId: CHANNEL,
        },
      });
    }
  } catch {
    // sem suporte (ex.: Expo Go antigo) — ignora
  }
}

/** Avisa o fim do descanso mesmo com o app em segundo plano. Retorna o id para cancelar. */
export async function scheduleRestEnd(seconds: number): Promise<string | null> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted || seconds < 1) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Descanso acabou ⏱️', body: 'Hora da próxima série!', data: { kind: 'rest' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(seconds), channelId: CHANNEL },
    });
  } catch {
    return null;
  }
}

export function cancelScheduled(id: string | null) {
  if (id) Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
