import * as Haptics from 'expo-haptics';

/** No celular, o aviso do timer é por vibração. */
export function beep(kind: 'tick' | 'go' | 'rest' | 'done') {
  const type =
    kind === 'done' ? Haptics.NotificationFeedbackType.Success : kind === 'rest' ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success;
  if (kind === 'tick') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  else Haptics.notificationAsync(type).catch(() => {});
}
