import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PHOTO_CREDIT, hasFreeDbPhotos, youtubeSearchUrl, youtubeUrl } from '../data/media';
import { MUSCLE_LABEL } from '../data/options';
import { useTheme } from '../store/AppStore';
import { alpha, muscleColor, palette, radius } from '../theme';
import type { Exercise, Muscle } from '../types';
import { Icon } from './ui';
import { YouTubePlayer } from './YouTubePlayer';

const MUSCLE_ICON: Record<Muscle, string> = {
  peito: 'shield',
  costas: 'git-network',
  ombros: 'triangle',
  biceps: 'fitness',
  triceps: 'fitness',
  quadriceps: 'walk',
  posterior: 'walk',
  gluteos: 'ellipse',
  panturrilha: 'footsteps',
  core: 'grid',
  cardio: 'heart',
};

/** Miniatura quadrada usada em listas. Usa a 1ª foto se existir. */
export function ExerciseThumb({ exercise, size = 56 }: { exercise: Exercise; size?: number }) {
  const c = muscleColor[exercise.muscle];
  const img = exercise.media?.images?.[0];
  return (
    <LinearGradient
      colors={[alpha(c, 0.35), alpha(c, 0.08)]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.28, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: alpha(c, 0.35), overflow: 'hidden' }}
    >
      <Icon name={MUSCLE_ICON[exercise.muscle]} size={size * 0.42} color={c} />
      {img ? <Image source={img} style={[StyleSheet.absoluteFill, { borderRadius: size * 0.28 }]} contentFit="cover" transition={200} /> : null}
    </LinearGradient>
  );
}

function VideoPlayer({ source }: { source: string | number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls allowsPictureInPicture={false} playsInline />;
}

/** Animação início → fim usando as duas fotos (substitui o vídeo enquanto não houver um). */
function FrameAnimation({ frames }: { frames: (string | number)[] }) {
  const t = useTheme();
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const i = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1100);
    return () => clearInterval(i);
  }, [playing, frames.length]);
  return (
    <>
      {frames.map((src, i) => (
        <Image key={i} source={src} style={[StyleSheet.absoluteFill, { opacity: i === frame ? 1 : 0 }]} contentFit="cover" transition={350} />
      ))}
      <View style={styles.frameBadge}>
        <View style={[styles.frameDot, { backgroundColor: frame === 0 ? t.accent : palette.faint }]} />
        <Text style={styles.frameText}>{frame === 0 ? 'Início' : 'Fim'}</Text>
      </View>
      <Pressable onPress={() => setPlaying((p) => !p)} style={styles.playBtn} hitSlop={8}>
        <Icon name={playing ? 'pause' : 'play'} size={18} color={palette.text} />
      </Pressable>
    </>
  );
}

type MediaTab = 'video' | 'anim' | 'fotos';

/** Bloco grande de mídia na tela do exercício: abas Vídeo (YouTube/mp4) / Animação / Fotos. */
export function ExerciseMediaViewer({ exercise }: { exercise: Exercise }) {
  const t = useTheme();
  const images = exercise.media?.images ?? [];
  const video = exercise.media?.video;
  const youtube = exercise.media?.youtube;
  const tabs: { id: MediaTab; label: string; icon: string }[] = [
    ...(youtube || video !== undefined ? [{ id: 'video' as const, label: 'Vídeo', icon: 'logo-youtube' }] : []),
    ...(images.length > 1 ? [{ id: 'anim' as const, label: 'Animação', icon: 'repeat' }] : []),
    ...(images.length ? [{ id: 'fotos' as const, label: 'Fotos', icon: 'images' }] : []),
  ];
  const [tab, setTab] = useState<MediaTab>(tabs[0]?.id ?? 'video');
  const [photo, setPhoto] = useState(0);
  const c = muscleColor[exercise.muscle];

  return (
    <View style={{ gap: 10 }}>
      {tabs.length > 1 && (
        <View style={styles.segmentBar}>
          {tabs.map((k) => (
            <Pressable key={k.id} onPress={() => setTab(k.id)} style={[styles.segmentItem, tab === k.id && { backgroundColor: t.accent }]}>
              <Icon name={k.icon} size={14} color={tab === k.id ? t.onAccent : palette.text} />
              <Text style={[styles.segmentLabel, { color: tab === k.id ? t.onAccent : palette.text }]}>{k.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.mediaBox}>
        {tab === 'video' && youtube ? (
          <YouTubePlayer videoId={youtube} />
        ) : tab === 'video' && video !== undefined ? (
          <VideoPlayer source={video} />
        ) : tab === 'anim' && images.length > 1 ? (
          <FrameAnimation frames={images} />
        ) : tab === 'fotos' && images.length ? (
          <Image source={images[photo]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <LinearGradient colors={[alpha(c, 0.32), alpha(c, 0.04), palette.surface]} style={[StyleSheet.absoluteFill, styles.placeholder]}>
            <View style={[styles.placeholderIcon, { borderColor: alpha(c, 0.5), backgroundColor: alpha(c, 0.12) }]}>
              <Icon name="play" size={34} color={c} />
            </View>
            <Text style={styles.placeholderTitle}>Sem foto ainda</Text>
            <Text style={styles.placeholderSub}>{MUSCLE_LABEL[exercise.muscle]}</Text>
          </LinearGradient>
        )}
      </View>

      {tab === 'fotos' && images.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {images.map((img, i) => (
            <Pressable key={i} onPress={() => setPhoto(i)} style={[styles.photoThumb, { borderColor: i === photo ? t.accent : palette.border }]}>
              <Image source={img} style={StyleSheet.absoluteFill} contentFit="cover" />
              <View style={styles.thumbLabel}>
                <Text style={styles.thumbLabelText}>{i === 0 ? 'Início' : i === images.length - 1 ? 'Fim' : `${i + 1}`}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        {youtube ? (
          <Pressable onPress={() => Linking.openURL(youtubeUrl(youtube))} style={styles.ytLink} hitSlop={6}>
            <Icon name="logo-youtube" size={16} color="#FF3D3D" />
            <Text style={styles.ytLinkText}>Abrir no YouTube</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => Linking.openURL(youtubeSearchUrl(exercise.name))} style={styles.ytLink} hitSlop={6}>
            <Icon name="logo-youtube" size={16} color="#FF3D3D" />
            <Text style={styles.ytLinkText}>Buscar vídeo no YouTube</Text>
          </Pressable>
        )}
        <Text style={styles.credit} numberOfLines={1}>
          {tab === 'video' && youtube ? 'Vídeo: YouTube' : hasFreeDbPhotos(exercise.id) ? PHOTO_CREDIT : youtube ? 'Capa: YouTube' : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mediaBox: { aspectRatio: 16 / 11, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  placeholderIcon: { width: 76, height: 76, borderRadius: 38, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  placeholderTitle: { color: palette.text, fontSize: 16, fontWeight: '800' },
  placeholderSub: { color: palette.muted, fontSize: 12 },
  segmentBar: { flexDirection: 'row', backgroundColor: palette.surface, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: palette.border, alignSelf: 'flex-start' },
  ytLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ytLinkText: { color: palette.text, fontSize: 13, fontWeight: '700' },
  segmentItem: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  segmentLabel: { fontSize: 12, fontWeight: '800' },
  photoThumb: { width: 84, height: 64, borderRadius: 12, borderWidth: 1.5, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbLabel: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,12,15,0.7)', paddingVertical: 2 },
  thumbLabelText: { color: palette.text, fontSize: 11, fontWeight: '800', textAlign: 'center' },
  credit: { color: palette.faint, fontSize: 11, textAlign: 'right', flexShrink: 1 },
  frameBadge: { position: 'absolute', bottom: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(10,12,15,0.8)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  frameDot: { width: 8, height: 8, borderRadius: 4 },
  frameText: { color: palette.text, fontSize: 12, fontWeight: '800' },
  playBtn: { position: 'absolute', bottom: 12, right: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(10,12,15,0.8)', alignItems: 'center', justifyContent: 'center' },
});
