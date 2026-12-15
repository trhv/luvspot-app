import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  AlertTriangle,
  BellOff,
  CheckCircle2,
  Fingerprint,
  LogOut,
  Trash2,
  Unlink,
} from 'lucide-react-native';
import { COLORS, STRINGS, useAuth } from '@luvspot/shared';
import { Button, Card, Input, ScreenContainer } from '@/components/ui';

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
  const {
    firebaseUser,
    userProfile,
    updatePreferences,
    unpair,
    signOut,
    deleteAccount,
  } = useAuth();

  const [updatingPref, setUpdatingPref] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const discreetNotifications =
    userProfile?.preferences.discreetNotifications ?? true;
  const biometricLockEnabled =
    userProfile?.preferences.biometricLockEnabled ?? false;
  const hasPushToken = Boolean(userProfile?.pushToken);
  const usesPasswordProvider = Boolean(
    firebaseUser?.providerData.some(
      (provider) => provider.providerId === 'password'
    )
  );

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

  const openDeleteModal = () => {
    setDeletePassword('');
    setDeleteError(null);
    setDeleteModalVisible(true);
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteModalVisible(false);
    setDeletePassword('');
    setDeleteError(null);
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError(null);

    if (usesPasswordProvider && !deletePassword.trim()) {
      setDeleteError(STRINGS.settings.deleteAccountPasswordRequired);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAccount(
        usesPasswordProvider ? deletePassword : undefined
      );
      setDeleteModalVisible(false);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'לא הצלחנו למחוק את החשבון כרגע. נסו שוב.';
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
    }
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
        <View className="gap-3">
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

          <View className="flex-row items-center gap-2 rounded-xl bg-surface-soft px-3 py-2">
            <CheckCircle2
              size={14}
              color={hasPushToken ? COLORS.sageDark : COLORS.charcoalSubtle}
            />
            <Text className="flex-1 text-xs text-charcoal-muted">
              {hasPushToken
                ? STRINGS.settings.pushNotificationsActive
                : STRINGS.settings.pushNotificationsInactive}
            </Text>
          </View>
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
          onPress={openDeleteModal}
        />
      </Card>

      {/* Permanent Account Deletion Modal */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 items-center justify-center bg-charcoal/50 px-5"
        >
          <Pressable
            className="absolute inset-0"
            onPress={closeDeleteModal}
            disabled={isDeleting}
          />
          <Card className="w-full max-w-md gap-4">
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-danger-soft">
                <AlertTriangle size={22} color={COLORS.danger} />
              </View>
              <Text className="flex-1 text-lg font-bold text-charcoal">
                {STRINGS.settings.deleteAccountModalTitle}
              </Text>
            </View>

            <Text className="text-sm leading-5 text-charcoal-muted">
              {STRINGS.settings.deleteAccountModalBody}
            </Text>

            {usesPasswordProvider ? (
              <Input
                label={STRINGS.settings.deleteAccountPasswordLabel}
                placeholder={STRINGS.settings.deleteAccountPasswordPlaceholder}
                value={deletePassword}
                onChangeText={(value) => {
                  setDeletePassword(value);
                  if (deleteError) setDeleteError(null);
                }}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isDeleting}
              />
            ) : null}

            {deleteError ? (
              <View className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5">
                <Text className="text-xs font-medium leading-4 text-danger">
                  {deleteError}
                </Text>
              </View>
            ) : null}

            <View className="mt-1 gap-2.5">
              <Button
                label={
                  isDeleting
                    ? STRINGS.settings.deleteAccountDeletingButton
                    : STRINGS.settings.deleteAccountConfirmButton
                }
                variant="danger"
                disabled={isDeleting}
                icon={<Trash2 size={16} color={COLORS.danger} />}
                onPress={() => void handleConfirmDeleteAccount()}
              />
              <Button
                label={STRINGS.settings.cancelAction}
                variant="outline"
                disabled={isDeleting}
                onPress={closeDeleteModal}
              />
            </View>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}
