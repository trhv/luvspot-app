import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BellOff, Fingerprint, Trash2, Unlink } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import { Button, Card, ScreenContainer } from '@/components/ui';

export default function SettingsScreen() {
  const router = useRouter();
  const [discreetNotifications, setDiscreetNotifications] = useState(true);
  const [biometricLockEnabled, setBiometricLockEnabled] = useState(false);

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
            onValueChange={setDiscreetNotifications}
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
            onValueChange={setBiometricLockEnabled}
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
          onPress={() => router.push('/(auth)/pairing')}
        />
        <Button
          label={STRINGS.settings.deleteAccountButton}
          variant="danger"
          icon={<Trash2 size={16} color={COLORS.danger} />}
          onPress={() => router.push('/(auth)/login')}
        />
      </Card>
    </ScreenContainer>
  );
}
