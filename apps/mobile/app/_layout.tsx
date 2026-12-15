import '../global.css';
import { I18nManager, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS, STRINGS } from '@luvspot/shared';

// Enforce Hebrew RTL layout globally at root entry point
I18nManager.allowRTL(true);
if (!I18nManager.isRTL) {
  I18nManager.forceRTL(true);
}

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.setAttribute('dir', 'rtl');
  document.documentElement.setAttribute('lang', 'he');
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.cream },
          headerTintColor: COLORS.charcoal,
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          contentStyle: { backgroundColor: COLORS.cream },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen
          name="booking/new"
          options={{
            title: STRINGS.booking.wizardTitle,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="booking/[id]"
          options={{
            title: STRINGS.booking.detailsTitle,
            presentation: 'card',
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
