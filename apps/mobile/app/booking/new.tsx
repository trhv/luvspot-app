import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Calendar,
  Clock,
  Send,
  Sparkles,
  Ticket,
  User,
} from 'lucide-react-native';
import {
  COLORS,
  DEFAULT_APPOINTMENT_DURATION_MINUTES,
  MAX_APPOINTMENT_NOTES_LENGTH,
  SEED_CATALOG,
  STRINGS,
  createAppointment,
  getCoupleRoom,
  getPartnerInfo,
  mapAppointmentError,
  useAuth,
  type CatalogItem,
  type CoupleRoom,
} from '@luvspot/shared';
import {
  AddonSelector,
  CatalogGrid,
  DateSlotPicker,
  PRESET_TIME_SLOTS,
  combineDateAndTime,
  formatScheduledDateHe,
  formatTimeValue,
  type TimeValue,
} from '@/components/booking';
import { Button, Card, Chip, Input, ScreenContainer } from '@/components/ui';

type WizardStep = 1 | 2 | 3;

const DEFAULT_TIME: TimeValue = {
  hours: PRESET_TIME_SLOTS[2].hours, // 22:00
  minutes: PRESET_TIME_SLOTS[2].minutes,
};

function getInitialDate(defaultTime: TimeValue): Date {
  const now = new Date();
  const todayCandidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    defaultTime.hours,
    defaultTime.minutes,
    0,
    0
  );

  if (todayCandidate.getTime() > now.getTime()) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

const STEP_LABELS: Record<WizardStep, string> = {
  1: STRINGS.booking.step1Title,
  2: STRINGS.booking.step2Title,
  3: STRINGS.booking.step3Title,
};

export default function NewBookingWizardScreen() {
  const router = useRouter();
  const { userProfile, isConfigured } = useAuth();

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    getInitialDate(DEFAULT_TIME)
  );
  const [selectedTime, setSelectedTime] = useState<TimeValue>(DEFAULT_TIME);

  const [selectedItemId, setSelectedItemId] = useState<string>(
    SEED_CATALOG[0].itemId
  );
  const [isCustom, setIsCustom] = useState(false);
  const [customTitle, setCustomTitle] = useState('');

  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const [coupleRoom, setCoupleRoom] = useState<CoupleRoom | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const coupleId = userProfile?.coupleId;
    if (!coupleId || !isConfigured) {
      setCoupleRoom(null);
      return;
    }

    let isMounted = true;
    void getCoupleRoom(coupleId)
      .then((room) => {
        if (isMounted) {
          setCoupleRoom(room);
        }
      })
      .catch(() => {
        // Partner details will be re-validated on submit
      });

    return () => {
      isMounted = false;
    };
  }, [userProfile?.coupleId, isConfigured]);

  const scheduledAt = useMemo(
    () => combineDateAndTime(selectedDate, selectedTime),
    [selectedDate, selectedTime]
  );

  const selectedCatalogItem = useMemo(
    () =>
      SEED_CATALOG.find((item) => item.itemId === selectedItemId) ??
      SEED_CATALOG[0],
    [selectedItemId]
  );

  const resolvedTitle = isCustom
    ? customTitle.trim()
    : selectedCatalogItem.titleHe;

  const partnerInfo = useMemo(() => {
    if (!coupleRoom || !userProfile?.uid) {
      return { partnerUid: null, partnerName: null };
    }
    return getPartnerInfo(coupleRoom, userProfile.uid);
  }, [coupleRoom, userProfile?.uid]);

  const formattedDate = useMemo(
    () => formatScheduledDateHe(scheduledAt),
    [scheduledAt]
  );
  const formattedTime = useMemo(
    () => formatTimeValue(selectedTime),
    [selectedTime]
  );

  const toggleAddon = (addon: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addon)
        ? prev.filter((item) => item !== addon)
        : [...prev, addon]
    );
  };

  const handleSelectCatalogItem = (item: CatalogItem) => {
    setSelectedItemId(item.itemId);
    setIsCustom(false);
    setErrorMessage(null);
  };

  const handleSelectCustom = () => {
    setIsCustom(true);
    setErrorMessage(null);
  };

  const handleNextStep = () => {
    setErrorMessage(null);

    if (step === 1) {
      if (scheduledAt <= Date.now()) {
        setErrorMessage(STRINGS.booking.pastTimeWarning);
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (isCustom && !customTitle.trim()) {
        setErrorMessage(STRINGS.booking.customTitleRequiredError);
        return;
      }
      setStep(3);
    }
  };

  const handlePrevStep = () => {
    setErrorMessage(null);
    setStep((prev) => (prev > 1 ? ((prev - 1) as WizardStep) : prev));
  };

  const handleSubmit = async () => {
    setErrorMessage(null);

    if (!isConfigured) {
      setErrorMessage(STRINGS.booking.firebaseNotConfiguredError);
      return;
    }

    if (!userProfile?.uid || !userProfile.coupleId) {
      setErrorMessage(STRINGS.booking.partnerNotReadyError);
      return;
    }

    if (scheduledAt <= Date.now()) {
      setErrorMessage(STRINGS.booking.pastTimeWarning);
      return;
    }

    if (isCustom && !customTitle.trim()) {
      setErrorMessage(STRINGS.booking.customTitleRequiredError);
      return;
    }

    setIsSubmitting(true);
    try {
      const room = coupleRoom ?? (await getCoupleRoom(userProfile.coupleId));
      if (!room) {
        setErrorMessage(STRINGS.booking.partnerNotReadyError);
        return;
      }

      const { partnerUid } = getPartnerInfo(room, userProfile.uid);
      if (!partnerUid) {
        setErrorMessage(STRINGS.booking.partnerNotReadyError);
        return;
      }

      await createAppointment({
        coupleId: userProfile.coupleId,
        createdByUid: userProfile.uid,
        assignedToUid: partnerUid,
        scheduledAt,
        durationMinutes: DEFAULT_APPOINTMENT_DURATION_MINUTES,
        selection: {
          categoryId: isCustom ? 'custom' : selectedCatalogItem.category,
          title: resolvedTitle,
          isCustom,
          addons: selectedAddons,
        },
        notes: notes.trim() || null,
      });

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setErrorMessage(mapAppointmentError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      {/* Progress Bar */}
      <View className="mb-6 gap-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-charcoal-subtle">
            שלב {step} מתוך 3
          </Text>
          <Text className="text-xs font-semibold text-terracotta">
            {STEP_LABELS[step]}
          </Text>
        </View>
        <View className="h-2 w-full overflow-hidden rounded-full bg-sand">
          <View
            className="h-full rounded-full bg-terracotta"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </View>
      </View>

      {/* Inline validation / error banner */}
      {errorMessage ? (
        <View className="mb-4 flex-row items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3">
          <AlertCircle size={18} color={COLORS.danger} />
          <Text className="flex-1 text-xs font-medium leading-5 text-danger">
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {/* Step 1: Date & Time */}
      {step === 1 ? (
        <View className="gap-5">
          <View className="flex-row items-center gap-2">
            <Calendar size={20} color={COLORS.terracotta} />
            <Text className="text-xl font-bold text-charcoal">
              {STRINGS.booking.step1Title}
            </Text>
          </View>

          <DateSlotPicker
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            onSelectDate={(date) => {
              setSelectedDate(date);
              setErrorMessage(null);
            }}
            onSelectTime={(time) => {
              setSelectedTime(time);
              setErrorMessage(null);
            }}
          />

          <Card variant="soft" className="flex-row items-center justify-between py-3.5">
            <View className="flex-row items-center gap-2">
              <Clock size={16} color={COLORS.sageDark} />
              <Text className="text-sm font-semibold text-charcoal">
                {formattedDate} · {formattedTime}
              </Text>
            </View>
            <Chip label={STRINGS.booking.durationLabel} tone="sage" />
          </Card>
        </View>
      ) : null}

      {/* Step 2: Choose the Treatment */}
      {step === 2 ? (
        <View className="gap-4">
          <View className="flex-row items-center gap-2">
            <Sparkles size={20} color={COLORS.terracotta} />
            <Text className="text-xl font-bold text-charcoal">
              {STRINGS.booking.step2Title}
            </Text>
          </View>

          <CatalogGrid
            selectedItemId={selectedItemId}
            isCustom={isCustom}
            customTitle={customTitle}
            onSelectItem={handleSelectCatalogItem}
            onSelectCustom={handleSelectCustom}
            onChangeCustomTitle={(text) => {
              setCustomTitle(text);
              if (errorMessage) setErrorMessage(null);
            }}
          />
        </View>
      ) : null}

      {/* Step 3: Add-ons & Receipt Summary */}
      {step === 3 ? (
        <View className="gap-5">
          <View className="flex-row items-center gap-2">
            <Ticket size={20} color={COLORS.terracotta} />
            <Text className="text-xl font-bold text-charcoal">
              {STRINGS.booking.step3Title}
            </Text>
          </View>

          <Card className="gap-4">
            <AddonSelector
              selectedAddons={selectedAddons}
              onToggleAddon={toggleAddon}
            />

            <View className="h-[1px] bg-sand" />

            <View className="gap-1">
              <Input
                label={STRINGS.booking.notesLabel}
                placeholder={STRINGS.booking.notesPlaceholder}
                value={notes}
                onChangeText={setNotes}
                maxLength={MAX_APPOINTMENT_NOTES_LENGTH}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="min-h-[84px]"
              />
              <Text className="text-left text-xs text-charcoal-subtle">
                {notes.length}/{MAX_APPOINTMENT_NOTES_LENGTH}
              </Text>
            </View>
          </Card>

          {/* LuvSpot Spa Ticket Preview */}
          <Card variant="sage" className="gap-3.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <Ticket size={15} color={COLORS.sageDark} />
                <Text className="text-xs font-bold text-sage-dark">
                  {STRINGS.booking.ticketPreviewTitle}
                </Text>
              </View>
              <Chip label={STRINGS.booking.durationLabel} tone="sage" />
            </View>

            <View className="gap-1">
              <Text className="text-xl font-bold text-charcoal">
                {resolvedTitle}
              </Text>
              {partnerInfo.partnerName ? (
                <View className="flex-row items-center gap-1.5">
                  <User size={13} color={COLORS.charcoalMuted} />
                  <Text className="text-xs text-charcoal-muted">
                    {STRINGS.booking.partnerLabelPrefix}{' '}
                    {partnerInfo.partnerName}
                  </Text>
                </View>
              ) : null}
            </View>

            <View className="h-[1px] bg-sage/25" />

            <View className="flex-row items-center gap-4">
              <View className="flex-row items-center gap-1.5">
                <Calendar size={15} color={COLORS.sageDark} />
                <Text className="text-sm font-semibold text-charcoal">
                  {formattedDate}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Clock size={15} color={COLORS.sageDark} />
                <Text className="text-sm font-semibold text-charcoal">
                  {formattedTime}
                </Text>
              </View>
            </View>

            {selectedAddons.length > 0 ? (
              <View className="flex-row flex-wrap gap-1.5 pt-0.5">
                {selectedAddons.map((addon) => (
                  <Chip key={addon} label={addon} tone="neutral" />
                ))}
              </View>
            ) : (
              <Text className="text-xs text-charcoal-subtle">
                {STRINGS.booking.noAddonsSelected}
              </Text>
            )}

            {notes.trim() ? (
              <View className="rounded-xl bg-surface/80 px-3 py-2.5">
                <Text className="text-xs leading-5 text-charcoal-muted">
                  ״{notes.trim()}״
                </Text>
              </View>
            ) : null}
          </Card>
        </View>
      ) : null}

      {/* Navigation Controls */}
      <View className="mt-6 flex-row gap-3">
        {step > 1 ? (
          <View className="flex-1">
            <Button
              label={STRINGS.booking.prevStep}
              variant="outline"
              disabled={isSubmitting}
              onPress={handlePrevStep}
            />
          </View>
        ) : null}

        <View className="flex-1">
          {step < 3 ? (
            <Button
              label={STRINGS.booking.nextStep}
              onPress={handleNextStep}
            />
          ) : (
            <Button
              label={
                isSubmitting
                  ? STRINGS.booking.submittingButton
                  : STRINGS.booking.submitButton
              }
              disabled={isSubmitting}
              icon={
                isSubmitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} />
                )
              }
              onPress={() => void handleSubmit()}
            />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
