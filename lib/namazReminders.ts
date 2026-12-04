import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { PRAYERS, NAMAZ_REMINDER_MINUTES } from '../constants/config';
import { getFollowedMasjids } from './api/masjidFollows';
import { formatTime } from './time';

const isExpoGo = Constants.appOwnership === 'expo';
const KIND = 'namaz-daily';

/** 'HH:MM:SS' minus N minutes -> { hour, minute }, wrapping past midnight. */
function minusMinutes(time: string, minutes: number): { hour: number; minute: number } {
  const [h, m] = time.split(':').map(Number);
  const total = (((h * 60 + m - minutes) % 1440) + 1440) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

/**
 * Makes the phone's daily namaz reminders match the masjids this person
 * follows: for every namaz time a followed masjid has set, one notification
 * every day, NAMAZ_REMINDER_MINUTES before it. Safe to call any time: it
 * removes the old reminders first, so following, unfollowing and changed
 * timings are all picked up. Runs on the phone, so it needs no server.
 */
export async function syncNamazReminders(userId: string): Promise<void> {
  try {
    const Notifications = await import('expo-notifications');

    // Remove the reminders we scheduled before.
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.content.data?.kind === KIND)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
    );

    const masjids = await getFollowedMasjids(userId);
    const withTimes = masjids.filter((m) => PRAYERS.some((p) => m[p.key]));
    if (withTimes.length === 0) return;

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    for (const masjid of withTimes) {
      for (const prayer of PRAYERS) {
        const time = masjid[prayer.key];
        if (!time) continue;
        const { hour, minute } = minusMinutes(time, NAMAZ_REMINDER_MINUTES);
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${prayer.label} in ${NAMAZ_REMINDER_MINUTES} minutes`,
            body: `${masjid.name}, ${formatTime(time)}`,
            data: { kind: KIND, masjidId: masjid.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId: 'default',
          },
        });
      }
    }
  } catch (err) {
    // Reminders are a convenience; never break the app over them.
    if (!isExpoGo) console.warn('Namaz reminder sync skipped:', err);
  }
}
