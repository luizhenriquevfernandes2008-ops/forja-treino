import { createElement } from 'react';

/** Player do YouTube no navegador (PC): iframe padrão. */
export function YouTubePlayer({ videoId }: { videoId: string }) {
  return createElement('iframe', {
    src: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
    title: 'Vídeo do exercício',
    allow: 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen',
    referrerPolicy: 'strict-origin-when-cross-origin',
    allowFullScreen: true,
    style: { position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 },
  });
}
