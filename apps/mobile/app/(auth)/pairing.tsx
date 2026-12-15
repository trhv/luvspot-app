import { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HeartHandshake, KeyRound, Share2 } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import {
  BrandHeader,
  Button,
  Card,
  Chip,
  Input,
  ScreenContainer,
} from '@/components/ui';

type PairingTab = 'invite' | 'join';

const PREVIEW_INVITE_CODE = 'LUV429';

export default function PairingScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PairingTab>('invite');
  const [inviteInput, setInviteInput] = useState('');

  const handleSharePreview = async () => {
    await Share.share({
      message: `${STRINGS.pairing.shareMessageTemplate}${PREVIEW_INVITE_CODE}`,
    });
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <View className="mb-6 items-center pt-2">
        <BrandHeader centered compact />
        <Text className="mt-4 text-2xl font-bold text-charcoal">
          {STRINGS.pairing.title}
        </Text>
        <Text className="mt-1.5 text-center text-sm leading-5 text-charcoal-muted">
          {STRINGS.pairing.subtitle}
        </Text>
      </View>

      {/* Segmented Tabs */}
      <View className="mb-5 flex-row rounded-2xl border border-sand bg-surface-soft p-1">
        <Pressable
          onPress={() => setActiveTab('invite')}
          className={`flex-1 items-center rounded-xl py-2.5 ${
            activeTab === 'invite' ? 'bg-surface' : ''
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              activeTab === 'invite' ? 'text-terracotta' : 'text-charcoal-muted'
            }`}
          >
            {STRINGS.pairing.inviteTab}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('join')}
          className={`flex-1 items-center rounded-xl py-2.5 ${
            activeTab === 'join' ? 'bg-surface' : ''
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              activeTab === 'join' ? 'text-terracotta' : 'text-charcoal-muted'
            }`}
          >
            {STRINGS.pairing.joinTab}
          </Text>
        </Pressable>
      </View>

      {activeTab === 'invite' ? (
        <Card className="items-center gap-4">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-terracotta-soft">
            <HeartHandshake size={24} color={COLORS.terracotta} />
          </View>

          <Text className="text-sm font-medium text-charcoal-muted">
            {STRINGS.pairing.yourCodeLabel}
          </Text>

          <View className="w-full items-center rounded-2xl border border-dashed border-terracotta/40 bg-cream py-5">
            <Text className="text-4xl font-bold tracking-[6px] text-charcoal">
              {PREVIEW_INVITE_CODE}
            </Text>
          </View>

          <Chip label={STRINGS.pairing.waitingStatus} tone="sage" />

          <Button
            label={STRINGS.pairing.shareWhatsApp}
            icon={<Share2 size={18} color={COLORS.white} />}
            size="lg"
            onPress={handleSharePreview}
          />
        </Card>
      ) : (
        <Card className="gap-4">
          <View className="items-center">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-sage-soft">
              <KeyRound size={22} color={COLORS.sageDark} />
            </View>
          </View>

          <Input
            label={STRINGS.pairing.enterCodeLabel}
            placeholder={STRINGS.pairing.enterCodePlaceholder}
            autoCapitalize="characters"
            maxLength={6}
            value={inviteInput}
            onChangeText={(text) => setInviteInput(text.toUpperCase())}
            className="text-center text-2xl font-bold tracking-[6px]"
          />

          <Button
            label={STRINGS.pairing.joinButton}
            variant="secondary"
            size="lg"
            onPress={() => router.replace('/(tabs)')}
          />
        </Card>
      )}

      <View className="mt-5 items-center gap-2">
        <Text className="text-xs text-charcoal-subtle">
          {STRINGS.pairing.comingSoonHint}
        </Text>
        <Button
          label="מעבר ליומן הזוגי (תצוגה מקדימה)"
          variant="ghost"
          onPress={() => router.replace('/(tabs)')}
        />
      </View>
    </ScreenContainer>
  );
}
