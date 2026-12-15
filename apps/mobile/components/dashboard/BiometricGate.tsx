import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { ShieldCheck } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import { BrandHeader, Button, Card, ScreenContainer } from '@/components/ui';

export interface BiometricGateProps {
  enabled: boolean;
  children: ReactNode;
}

export function BiometricGate({ enabled, children }: BiometricGateProps) {
  const isNative = Platform.OS !== 'web';
  const shouldGate = enabled && isNative;

  const [isUnlocked, setIsUnlocked] = useState(!shouldGate);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const authInFlightRef = useRef(false);

  const authenticate = useCallback(async () => {
    if (!shouldGate || authInFlightRef.current) {
      return;
    }

    authInFlightRef.current = true;
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      // If hardware or enrollment was removed on the device, allow fallback to device passcode
      // or unlock gracefully if no device security exists at all.
      if (!hasHardware && !isEnrolled) {
        setIsUnlocked(true);
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: STRINGS.biometric.promptMessage,
        cancelLabel: STRINGS.biometric.cancelLabel,
        fallbackLabel: STRINGS.biometric.fallbackLabel,
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsUnlocked(true);
        setAuthError(null);
      } else {
        setIsUnlocked(false);
        setAuthError(STRINGS.biometric.authFailed);
      }
    } catch {
      setIsUnlocked(false);
      setAuthError(STRINGS.biometric.authFailed);
    } finally {
      authInFlightRef.current = false;
      setIsAuthenticating(false);
    }
  }, [shouldGate]);

  // Trigger lock & prompt when enabled turns on
  useEffect(() => {
    if (!shouldGate) {
      setIsUnlocked(true);
      setAuthError(null);
      return;
    }

    setIsUnlocked(false);
    void authenticate();
  }, [shouldGate, authenticate]);

  // Re-lock whenever returning from background
  useEffect(() => {
    if (!shouldGate) {
      return;
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;

      if (previousState === 'background' && nextState === 'active') {
        setIsUnlocked(false);
        void authenticate();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [shouldGate, authenticate]);

  if (!shouldGate || isUnlocked) {
    return <>{children}</>;
  }

  return (
    <ScreenContainer
      scrollable={false}
      edges={['top', 'bottom', 'left', 'right']}
      contentClassName="justify-center"
    >
      <View className="mb-8 items-center">
        <BrandHeader centered showTagline />
      </View>

      <Card className="items-center gap-4">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-sage-soft">
          <ShieldCheck size={28} color={COLORS.sageDark} />
        </View>

        <Text className="text-center text-xl font-bold text-charcoal">
          {STRINGS.biometric.title}
        </Text>

        <Text className="text-center text-sm leading-5 text-charcoal-muted">
          {STRINGS.biometric.subtitle}
        </Text>

        {authError ? (
          <View className="w-full rounded-2xl bg-danger-soft px-3.5 py-2.5">
            <Text className="text-center text-xs font-medium text-danger">
              {authError}
            </Text>
          </View>
        ) : null}

        <Button
          label={STRINGS.biometric.unlockButton}
          size="lg"
          disabled={isAuthenticating}
          onPress={() => void authenticate()}
        />
      </Card>
    </ScreenContainer>
  );
}
