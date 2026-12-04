import { PRAYERS, NAMAZ_REMINDER_MINUTES } from '../constants/config';
import { getFollowedMasjids } from './api/masjidFollows';
import { ensureNotificationAccess, NotificationAccess } from './notifications';
import { formatTime } from './time';

const KIND = 'namaz';
const OLD_KIND = 'namaz-daily'; // an earlier version of this feature
const DAYS_AHEAD = 14; // how many days of reminders are kept scheduled
const MAX_SCHEDULED = 300; // Android allows about 500 alarms per app

export type ReminderSyncResult = {
  access: NotificationAccess;
  masjids: number;
  scheduled: number;
};

/**
 * Makes the phone's namaz reminders match the masjids this person follows:
 * one notification NAMAZ_REMINDER_MINUTES before every namaz time a followed
 * masjid has set, for the next DAYS_AHEAD days. It removes the old reminders
 * first, so following, unfollowing and changed timings are all picked up.
 * Runs on the phone (no server needed) and is refreshed every time the app
 * opens, which keeps the 14-day window rolling.
 */
export async function syncNamazReminders(userId: string): Promise<ReminderSyncResult> {
  const result: ReminderSyncResult = { access: 'unavailable', masjids: 0, scheduled: 0 };
  try {
    const Notifications = await import('expo-notifications');

    // Remove the reminders we scheduled before.
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      existing
        .filter((n) => n.content.data?.kind === KIND || n.content.data?.kind === OLD_KIND)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
    );

    const masjids = await getFollowedMasjids(userId);
    result.masjids = masjids.length;
    const withTimes = masjids.filter((m) => PRAYERS.some((p) => m[p.key]));
    if (withTimes.length === 0) {
      result.access = 'granted';
      return result;
    }

    result.access = await ensureNotificationAccess();
    if (result.access !== 'granted') return result;

    const now = Date.now();
    const planned: { date: Date; title: string; body: string; masjidId: string }[] = [];

    for (let day = 0; day < DAYS_AHEAD; day++) {
      for (const masjid of withTimes) {
        for (const prayer of PRAYERS) {
          const time = masjid[prayer.key];
          if (!time) continue;
          const [h, m] = time.split(':').map(Number);
          const when = new Date();
          when.setDate(when.getDate() + day);
          when.setHours(h, m - NAMAZ_REMINDER_MINUTES, 0, 0);
          if (when.getTime() <= now) continue;
          planned.push({
            date: when,
            title: `${prayer.label} in ${NAMAZ_REMINDER_MINUTES} minutes`,
            body: `${masjid.name}, ${formatTime(time)}`,
            masjidId: masjid.id,
          });
        }
      }
    }

    planned.sort((a, b) => a.date.getTime() - b.date.getTime());

    for (const item of planned.slice(0, MAX_SCHEDULED)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: item.title, body: item.body, data: { kind: KIND, masjidId: item.masjidId } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.date,
          channelId: 'reminders',
        },
      });
      result.scheduled += 1;
    }
  } catch (err) {
    // Reminders are a convenience; never break the app over them.
    console.warn('Namaz reminder sync skipped:', err);
  }
  return result;
}

/** Shows a test notification after a few seconds, so people can check their phone is set up. */
export async function sendTestReminder(): Promise<NotificationAccess> {
  const access = await ensureNotificationAccess();
  if (access !== 'granted') return access;
  try {
    const Notifications = await import('expo-notifications');
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test notification',
        body: `Reminders are working. You will get a namaz reminder ${NAMAZ_REMINDER_MINUTES} minutes before each namaz.`,
        data: { kind: 'test' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 8,
        channelId: 'reminders',
      },
    });
  } catch (err) {
    console.warn('Test notification failed:', err);
    return 'unavailable';
  }
  return access;
}
