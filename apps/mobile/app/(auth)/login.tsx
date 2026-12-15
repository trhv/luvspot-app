import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import {
  BrandHeader,
  Button,
  Card,
  Chip,
  Input,
  ScreenContainer,
} from '@/components/ui';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      contentClassName="flex-grow justify-center py-8"
    >
      <View className="mb-8 items-center">
        <BrandHeader centered showTagline />
      </View>

      <Card className="gap-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-xl font-bold text-charcoal">
            {STRINGS.auth.loginTitle}
          </Text>
          <Chip label="Milestone 1" tone="terracotta" />
        </View>

        <Text className="text-sm leading-5 text-charcoal-muted">
          {STRINGS.auth.loginSubtitle}
        </Text>

        <Input
          label={STRINGS.auth.emailLabel}
          placeholder={STRINGS.auth.emailPlaceholder}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Input
          label={STRINGS.auth.passwordLabel}
          placeholder={STRINGS.auth.passwordPlaceholder}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <View className="mt-2 gap-3">
          <Button
            label={STRINGS.auth.signInButton}
            size="lg"
            onPress={() => router.replace('/(auth)/pairing')}
          />
          <Button
            label={STRINGS.auth.registerButton}
            variant="outline"
            onPress={() => router.replace('/(auth)/pairing')}
          />
        </View>

        <View className="mt-2 flex-row items-center justify-center gap-2 rounded-2xl bg-surface-soft px-3 py-2.5">
          <Lock size={14} color={COLORS.charcoalSubtle} />
          <Text className="text-xs text-charcoal-subtle">
            {STRINGS.auth.comingSoonHint}
          </Text>
        </View>
      </Card>

      <View className="mt-6">
        <Button
          label="דילוג למסך הבית (תצוגה מקדימה)"
          variant="ghost"
          onPress={() => router.replace('/(tabs)')}
        />
      </View>
    </ScreenContainer>
  );
}
