import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useStore, useTheme } from '../store/AppStore';
import { palette } from '../theme';

export default function Gate() {
  const { hydrated, profile, plan } = useStore();
  const t = useTheme();
  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator color={palette.text} />
      </View>
    );
  }
  return <Redirect href={profile && plan ? '/(tabs)' : '/onboarding'} />;
}
