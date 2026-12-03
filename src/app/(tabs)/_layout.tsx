import { Redirect, Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/ui';
import { useStore, useTheme } from '../../store/AppStore';

const TABS = [
  { name: 'index', title: 'Hoje', icon: 'flash' },
  { name: 'plan', title: 'Plano', icon: 'calendar' },
  { name: 'exercises', title: 'Exercícios', icon: 'barbell' },
  { name: 'progress', title: 'Progresso', icon: 'stats-chart' },
  { name: 'profile', title: 'Perfil', icon: 'person' },
] as const;

export default function TabsLayout() {
  const t = useTheme();
  const { hydrated, profile } = useStore();
  const insets = useSafeAreaInsets();
  if (hydrated && !profile) return <Redirect href="/onboarding" />;

  const bottom = Platform.OS === 'web' ? 10 : Math.max(insets.bottom, 10);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: t.bg },
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.faint,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border, height: 58 + bottom, paddingTop: 6, paddingBottom: bottom },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => <Icon name={focused ? tab.icon : `${tab.icon}-outline`} size={22} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
