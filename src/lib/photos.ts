import { Directory, File, Paths } from 'expo-file-system';

/** Copia a foto escolhida para a pasta de documentos do app (o cache pode ser limpo pelo sistema). */
export async function persistPhoto(uri: string, id: string): Promise<string> {
  const dir = new Directory(Paths.document, 'progress-photos');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `${id}.jpg`);
  await new File(uri).copy(dest);
  return dest.uri;
}

export function removePhoto(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // já foi apagada
  }
}
