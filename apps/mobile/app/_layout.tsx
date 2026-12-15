import '../global.css';
import { useEffect } from 'react';
import { ActivityIndicator, I18nManager, Platform, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, COLORS, STRINGS, useAuth } from '@luvspot/shared';
import { BiometricGate } from '@/components/dashboard/BiometricGate';
import { BrandHeader } from '@/components/ui';
import { ensureMobileFirebaseInitialized } from '@/lib/firebaseInit';

// Enforce Hebrew RTL layout globally at root entry point
I18nManager.allowRTL(true);
if (!I18nManager.isRTL) {
  I18nManager.forceRTL(true);
}

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.setAttribute('dir', 'rtl');
  document.documentElement.setAttribute('lang', 'he');
}

// Configure Firebase Auth persistence (AsyncStorage on native, browser on web)
ensureMobileFirebaseInitialized();

function RootNavigator() {
  const { firebaseUser, userProfile, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const firstSegment = segments[0];
    const secondSegment = segments[1];
    const inAuthGroup = firstSegment === '(auth)';

    if (!firebaseUser) {
      if (!(inAuthGroup && secondSegment === 'login')) {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (!userProfile?.coupleId) {
      if (!(inAuthGroup && secondSegment === 'pairing')) {
        router.replace('/(auth)/pairing');
      }
      return;
    }

    if (inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [firebaseUser, userProfile?.coupleId, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-5 bg-cream px-6">
        <BrandHeader centered showTagline />
        <ActivityIndicator size="large" color={COLORS.terracotta} />
        <Text className="text-sm text-charcoal-muted">
          {STRINGS.auth.loadingText}
        </Text>
      </View>
    );
  }

  const biometricEnabled = Boolean(
    firebaseUser && userProfile?.preferences.biometricLockEnabled
  );

  return (
    <BiometricGate enabled={biometricEnabled}>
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
    </BiometricGate>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
