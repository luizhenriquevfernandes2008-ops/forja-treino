import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

/**
 * Player do YouTube no celular (Android/iOS) via WebView.
 * O embed é carregado dentro de um HTML com baseUrl próprio, porque o YouTube
 * recusa embeds sem página de origem (erro 152/153).
 */
export function YouTubePlayer({ videoId }: { videoId: string }) {
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;padding:0;height:100%;background:#000}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head>
<body><iframe src="https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1"
allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></body></html>`;
  return (
    <WebView
      style={StyleSheet.absoluteFill}
      source={{ html, baseUrl: 'https://forja.app' }}
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction={false}
      javaScriptEnabled
      originWhitelist={['*']}
    />
  );
}
