// Notificações agendadas não funcionam no navegador: lembretes e aviso de descanso só no celular.
export const notifySupported = false;
export async function ensurePermission() {
  return false;
}
export async function syncReminders(_days: { weekday: number; title: string }[], _reminder?: { enabled: boolean; hour: number; minute: number }) {}
export async function scheduleRestEnd(_seconds: number): Promise<string | null> {
  return null;
}
export function cancelScheduled(_id: string | null) {}
