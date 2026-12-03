import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { Oswald_600SemiBold, Oswald_700Bold } from '@expo-google-fonts/oswald';
import { Rajdhani_700Bold } from '@expo-google-fonts/rajdhani';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { AppStoreProvider, useTheme } from '../store/AppStore';

/** No navegador, limita a largura para parecer um celular durante o desenvolvimento. */
function PhoneFrame({ children }: { children: ReactNode }) {
  const t = useTheme();
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: '#050607', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, backgroundColor: t.bg, overflow: 'hidden', borderLeftWidth: 1, borderRightWidth: 1, borderColor: t.border }}>
        {children}
      </View>
    </View>
  );
}

function ThemedStack() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="workout/[day]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  // fontes da identidade visual (carregam em segundo plano; até lá usa a fonte do sistema)
  useFonts({ Oswald_600SemiBold, Oswald_700Bold, BebasNeue_400Regular, Nunito_800ExtraBold, Nunito_900Black, Rajdhani_700Bold });
  return (
    <AppStoreProvider>
      <StatusBar style="light" />
      <PhoneFrame>
        <ThemedStack />
      </PhoneFrame>
    </AppStoreProvider>
  );
}
