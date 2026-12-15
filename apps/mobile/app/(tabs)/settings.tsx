import { useState } from 'react';
import { Alert, Platform, Switch, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  BellOff,
  Fingerprint,
  LogOut,
  Trash2,
  Unlink,
} from 'lucide-react-native';
import { COLORS, STRINGS, useAuth } from '@luvspot/shared';
import { Button, Card, ScreenContainer } from '@/components/ui';

function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void
): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: STRINGS.settings.cancelAction, style: 'cancel' },
    {
      text: STRINGS.settings.confirmAction,
      style: 'destructive',
      onPress: onConfirm,
    },
  ]);
}

export default function SettingsScreen() {
  const { userProfile, updatePreferences, unpair, signOut } = useAuth();
  const [updatingPref, setUpdatingPref] = useState(false);

  const discreetNotifications =
    userProfile?.preferences.discreetNotifications ?? true;
  const biometricLockEnabled =
    userProfile?.preferences.biometricLockEnabled ?? false;

  const handleToggleDiscreet = async (nextValue: boolean) => {
    setUpdatingPref(true);
    try {
      await updatePreferences({ discreetNotifications: nextValue });
    } catch {
      Alert.alert('שגיאה', 'לא הצלחנו לשמור את ההגדרה. נסו שוב.');
    } finally {
      setUpdatingPref(false);
    }
  };

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (nextValue) {
      if (Platform.OS === 'web') {
        Alert.alert(
          STRINGS.biometric.unsupportedTitle,
          STRINGS.biometric.unsupportedBody
        );
        return;
      }

      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          STRINGS.biometric.unsupportedTitle,
          STRINGS.biometric.unsupportedBody
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: STRINGS.biometric.promptMessage,
        cancelLabel: STRINGS.biometric.cancelLabel,
        fallbackLabel: STRINGS.biometric.fallbackLabel,
        disableDeviceFallback: false,
      });

      if (!result.success) {
        return;
      }
    }

    setUpdatingPref(true);
    try {
      await updatePreferences({ biometricLockEnabled: nextValue });
    } catch {
      Alert.alert('שגיאה', 'לא הצלחנו לעדכן את הגדרת הנעילה הביומטרית.');
    } finally {
      setUpdatingPref(false);
    }
  };

  const handleUnpair = () => {
    confirmAction(
      STRINGS.settings.unpairConfirmTitle,
      STRINGS.settings.unpairConfirmBody,
      () => {
        void unpair();
      }
    );
  };

  const handleDeleteAccountInfo = () => {
    Alert.alert(
      STRINGS.settings.deleteAccountButton,
      STRINGS.settings.deleteAccountComingSoon
    );
  };

  return (
    <ScreenContainer>
      <View className="mb-6">
        <Text className="text-2xl font-bold text-charcoal">
          {STRINGS.settings.title}
        </Text>
        <Text className="mt-1 text-sm text-charcoal-muted">
          {STRINGS.settings.subtitle}
        </Text>
      </View>

      {/* Privacy & Security */}
      <Text className="mb-2.5 text-xs font-semibold text-charcoal-subtle">
        {STRINGS.settings.privacySection}
      </Text>
      <Card className="mb-6 gap-5">
        <View className="flex-row items-center justify-between gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-terracotta-soft">
            <BellOff size={18} color={COLORS.terracotta} />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-charcoal">
              {STRINGS.settings.discreetTitle}
            </Text>
            <Text className="mt-0.5 text-xs leading-4 text-charcoal-muted">
              {STRINGS.settings.discreetSubtitle}
            </Text>
          </View>
          <Switch
            value={discreetNotifications}
            disabled={updatingPref}
            onValueChange={(value) => void handleToggleDiscreet(value)}
            trackColor={{ false: COLORS.sand, true: COLORS.sage }}
            thumbColor={COLORS.white}
          />
        </View>

        <View className="h-[1px] bg-sand" />

        <View className="flex-row items-center justify-between gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-sage-soft">
            <Fingerprint size={18} color={COLORS.sageDark} />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-charcoal">
              {STRINGS.settings.biometricTitle}
            </Text>
            <Text className="mt-0.5 text-xs leading-4 text-charcoal-muted">
              {STRINGS.settings.biometricSubtitle}
            </Text>
          </View>
          <Switch
            value={biometricLockEnabled}
            disabled={updatingPref}
            onValueChange={(value) => void handleToggleBiometric(value)}
            trackColor={{ false: COLORS.sand, true: COLORS.sage }}
            thumbColor={COLORS.white}
          />
        </View>
      </Card>

      {/* Account & Pairing */}
      <Text className="mb-2.5 text-xs font-semibold text-charcoal-subtle">
        {STRINGS.settings.accountSection}
      </Text>
      <Card className="gap-3">
        <Button
          label={STRINGS.settings.unpairButton}
          variant="outline"
          icon={<Unlink size={16} color={COLORS.charcoal} />}
          onPress={handleUnpair}
        />
        <Button
          label={STRINGS.settings.signOutButton}
          variant="outline"
          icon={<LogOut size={16} color={COLORS.charcoal} />}
          onPress={() => void signOut()}
        />
        <Button
          label={STRINGS.settings.deleteAccountButton}
          variant="danger"
          icon={<Trash2 size={16} color={COLORS.danger} />}
          onPress={handleDeleteAccountInfo}
        />
      </Card>
    </ScreenContainer>
  );
}
