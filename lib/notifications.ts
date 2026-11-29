import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

const isExpoGo = Constants.appOwnership === 'expo';

// expo-notifications throws just from being imported when running inside
// Expo Go (SDK 53+ removed remote push support there entirely) — not only
// when its functions are called. So we never import it at the top of this
// file; instead we lazy-load it only when we're NOT in Expo Go, inside
// each function, guarded by isExpoGo checks below. This keeps the rest of
// the app working normally in Expo Go, with only these specific features
// no-op'ing there.

let notificationHandlerSet = false;

function ensureHandlerSet(Notifications: typeof import('expo-notifications')) {
  if (notificationHandlerSet) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  notificationHandlerSet = true;
}

/**
 * Requests permission and registers this device's Expo push token against
 * the user's profile. Remote push notifications only work in a real
 * dev/production build — Expo Go (SDK 53+) no longer supports them at
 * all, so this silently no-ops there instead of throwing.
 */
export async function registerForPushNotifications(userId: string): Promise<string | null> {
  if (isExpoGo) return null;

  try {
    const Notifications = await import('expo-notifications');
    const Device = await import('expo-device');
    ensureHandlerSet(Notifications);

    if (!Device.isDevice) return null; // push doesn't work on simulators

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;

    await supabase
      .from('push_tokens')
      .upsert({ user_id: userId, expo_push_token: token }, { onConflict: 'expo_push_token' });

    return token;
  } catch (err) {
    console.warn('Push notification registration skipped:', err);
    return null;
  }
}

/**
 * Schedules a local notification for a scheduled Majlis reminder. Local
 * notifications work in Expo Go SDK 53+ (only remote/push was removed
 * there), so this still functions normally during testing.
 */
export async function scheduleReminderNotification(
  majlisId: string,
  title: string,
  startDateTime: Date,
  minutesBefore: number,
  kind: 'Majlis' | 'Amaal' = 'Majlis'
): Promise<string | null> {
  try {
    const Notifications = await import('expo-notifications');
    ensureHandlerSet(Notifications);

    const triggerDate = new Date(startDateTime.getTime() - minutesBefore * 60 * 1000);
    if (triggerDate.getTime() <= Date.now()) return null; // don't schedule for the past

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${kind} reminder`,
        body: `${title} starts in ${minutesBefore} minutes.`,
        data: { majlisId },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
    });

    return id;
  } catch (err) {
    console.warn('Local reminder scheduling skipped:', err);
    return null;
  }
}

export async function cancelReminderNotification(notificationId: string): Promise<void> {
  try {
    const Notifications = await import('expo-notifications');
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (err) {
    console.warn('Cancel reminder skipped:', err);
  }
}
