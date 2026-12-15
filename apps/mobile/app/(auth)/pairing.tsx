import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Share,
  Text,
  View,
} from 'react-native';
import {
  AlertCircle,
  HeartHandshake,
  KeyRound,
  LogOut,
  RefreshCw,
  Share2,
} from 'lucide-react-native';
import {
  COLORS,
  STRINGS,
  getOrCreateCoupleInvite,
  joinCoupleByCode,
  normalizeInviteCode,
  subscribeToCoupleRoom,
  useAuth,
  type CoupleRoom,
} from '@luvspot/shared';
import {
  BrandHeader,
  Button,
  Card,
  Chip,
  Input,
  ScreenContainer,
} from '@/components/ui';

type PairingTab = 'invite' | 'join';

export default function PairingScreen() {
  const { userProfile, setCoupleId, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<PairingTab>('invite');
  const [coupleRoom, setCoupleRoom] = useState<CoupleRoom | null>(null);
  const [loadingInvite, setLoadingInvite] = useState(true);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [inviteInput, setInviteInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const syncingActiveRef = useRef(false);

  const loadInvite = useCallback(
    async (forceNew = false) => {
      if (!userProfile) return;

      setLoadingInvite(true);
      setInviteError(null);
      try {
        const room = await getOrCreateCoupleInvite(
          { uid: userProfile.uid, displayName: userProfile.displayName },
          { forceNew }
        );
        setCoupleRoom(room);
      } catch (err) {
        setInviteError(
          err instanceof Error
            ? err.message
            : 'לא הצלחנו ליצור קוד הזמנה. נסו שוב.'
        );
      } finally {
        setLoadingInvite(false);
      }
    },
    [userProfile]
  );

  // Initialize pending couple invite when profile is ready
  useEffect(() => {
    if (!userProfile || userProfile.coupleId) return;
    void loadInvite(false);
  }, [userProfile, loadInvite]);

  // Listen in real-time to the pending couple room; auto-complete pairing once status becomes 'active'
  useEffect(() => {
    if (!coupleRoom?.coupleId || !userProfile || userProfile.coupleId) {
      return;
    }

    const unsubscribe = subscribeToCoupleRoom(
      coupleRoom.coupleId,
      (updatedRoom) => {
        if (!updatedRoom) return;
        setCoupleRoom(updatedRoom);

        if (
          updatedRoom.status === 'active' &&
          !syncingActiveRef.current
        ) {
          syncingActiveRef.current = true;
          void setCoupleId(updatedRoom.coupleId).catch((err) => {
            syncingActiveRef.current = false;
            setInviteError(
              err instanceof Error
                ? err.message
                : 'החיבור אושר אך אירעה שגיאה בעדכון הפרופיל.'
            );
          });
        }
      },
      (err) => {
        setInviteError(err.message);
      }
    );

    return unsubscribe;
  }, [coupleRoom?.coupleId, userProfile, setCoupleId]);

  const handleShareInvite = async () => {
    if (!coupleRoom?.inviteCode) return;

    const message = `${STRINGS.pairing.shareMessageTemplate}${coupleRoom.inviteCode}`;
    try {
      await Share.share({ message });
    } catch {
      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(message);
        Alert.alert('הקוד הועתק', `הודעת ההזמנה הועתקה: ${coupleRoom.inviteCode}`);
      }
    }
  };

  const handleJoinByCode = async () => {
    if (!userProfile) return;

    setJoinError(null);
    const normalized = normalizeInviteCode(inviteInput);
    if (normalized.length !== 6) {
      setJoinError('יש להזין קוד הזמנה מלא בן 6 תווים.');
      return;
    }

    setJoining(true);
    try {
      await joinCoupleByCode(
        { uid: userProfile.uid, displayName: userProfile.displayName },
        normalized
      );
      // AuthProvider's real-time profile subscription updates coupleId and routes to /(tabs)
    } catch (err) {
      setJoinError(
        err instanceof Error
          ? err.message
          : 'לא הצלחנו להתחבר עם הקוד שהוזן. נסו שוב.'
      );
    } finally {
      setJoining(false);
    }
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
            {loadingInvite ? (
              <View className="items-center gap-2 py-1">
                <ActivityIndicator size="small" color={COLORS.terracotta} />
                <Text className="text-xs text-charcoal-muted">
                  {STRINGS.pairing.generatingCode}
                </Text>
              </View>
            ) : (
              <Text
                selectable
                className="text-4xl font-bold tracking-[6px] text-charcoal"
              >
                {coupleRoom?.inviteCode ?? '------'}
              </Text>
            )}
          </View>

          {inviteError ? (
            <View className="w-full flex-row items-center gap-2 rounded-2xl bg-danger-soft px-3.5 py-3">
              <AlertCircle size={16} color={COLORS.danger} />
              <Text className="flex-1 text-xs font-medium text-danger">
                {inviteError}
              </Text>
            </View>
          ) : (
            <Chip label={STRINGS.pairing.waitingStatus} tone="sage" />
          )}

          <Button
            label={STRINGS.pairing.shareWhatsApp}
            icon={<Share2 size={18} color={COLORS.white} />}
            size="lg"
            disabled={loadingInvite || !coupleRoom?.inviteCode}
            onPress={() => void handleShareInvite()}
          />

          <Button
            label={STRINGS.pairing.refreshCodeButton}
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={15} color={COLORS.terracotta} />}
            disabled={loadingInvite}
            onPress={() => void loadInvite(true)}
          />

          <Text className="text-center text-xs leading-4 text-charcoal-subtle">
            {STRINGS.pairing.validForHint}
          </Text>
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
            autoCorrect={false}
            maxLength={6}
            editable={!joining}
            value={inviteInput}
            onChangeText={(text) => {
              setInviteInput(normalizeInviteCode(text));
              if (joinError) setJoinError(null);
            }}
            onSubmitEditing={() => void handleJoinByCode()}
            className="text-center text-2xl font-bold tracking-[6px]"
          />

          {joinError ? (
            <View className="flex-row items-center gap-2 rounded-2xl bg-danger-soft px-3.5 py-3">
              <AlertCircle size={16} color={COLORS.danger} />
              <Text className="flex-1 text-xs font-medium leading-4 text-danger">
                {joinError}
              </Text>
            </View>
          ) : null}

          <Button
            label={STRINGS.pairing.joinButton}
            variant="secondary"
            size="lg"
            disabled={joining || inviteInput.length !== 6}
            icon={
              joining ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : undefined
            }
            onPress={() => void handleJoinByCode()}
          />
        </Card>
      )}

      <View className="mt-6 items-center gap-2">
        <Text className="text-xs text-charcoal-subtle">
          {STRINGS.pairing.comingSoonHint}
        </Text>
        <Button
          label={STRINGS.auth.signOutButton}
          variant="ghost"
          size="sm"
          icon={<LogOut size={15} color={COLORS.terracotta} />}
          onPress={() => void signOut()}
        />
      </View>
    </ScreenContainer>
  );
}
