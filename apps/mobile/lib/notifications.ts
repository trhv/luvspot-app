import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { COLORS } from '@luvspot/shared';

const DEFAULT_ANDROID_CHANNEL_ID = 'default';

let handlerConfigured = false;

/**
 * Configures how incoming push notifications are displayed while the app is in the foreground.
 */
export function configureForegroundNotifications(): void {
  if (handlerConfigured || Platform.OS === 'web') {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  handlerConfigured = true;
}

function resolveEasProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as
    | { eas?: { projectId?: string } }
    | undefined;
  const fromExpoConfig = extra?.eas?.projectId;
  const fromEasConfig = Constants.easConfig?.projectId;
  const fromEnv = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

  return fromExpoConfig || fromEasConfig || fromEnv || undefined;
}

/**
 * Requests notification permissions and fetches an Expo Push Token
 * (works across both Android FCM and iOS APNs).
 * Returns null on web, emulators/simulators, denied permissions, or if projectId is unavailable.
 */
export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  if (Platform.OS === 'web') {
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(
      DEFAULT_ANDROID_CHANNEL_ID,
      {
        name: 'LuvSpot',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: COLORS.terracotta,
      }
    );
  }

  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  try {
    const projectId = resolveEasProjectId();
    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return tokenResponse.data || null;
  } catch (error) {
    console.warn('[LuvSpot] Failed to obtain Expo push token:', error);
    return null;
  }
}

/**
 * Extracts an appointmentId from a tapped notification payload, if present.
 */
export function extractAppointmentIdFromResponse(
  response: Notifications.NotificationResponse | null
): string | null {
  const data = response?.notification.request.content.data as
    | Record<string, unknown>
    | undefined;

  if (!data || typeof data.appointmentId !== 'string') {
    return null;
  }

  return data.appointmentId.trim() || null;
}
