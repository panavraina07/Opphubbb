import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Opportunity } from '../types/opportunity';
import { getDeadlineInfo } from '../utils/deadline';

const REMINDERS_KEY = '@opphub_scheduled_reminders';
const CHANNEL_ID = 'deadline-reminders';

// Show alerts even when the app is open in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type ReminderMap = Record<string, string>; // opportunityId -> notificationId

export async function getScheduledReminders(): Promise<ReminderMap> {
  try {
    const raw = await AsyncStorage.getItem(REMINDERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function saveScheduledReminders(map: ReminderMap): Promise<void> {
  await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(map));
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Deadline Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Schedules a local reminder notification (Expo Go compatible) for an opportunity.
 * - If deadline is > 3 days away, fires 3 days prior at 9:00 AM.
 * - If deadline is within 3 days, fires in 1 minute (or 10 seconds if today).
 * - If ongoing/no exact date, fires a follow-up reminder in 24 hours.
 */
export async function toggleDeadlineReminder(
  item: Opportunity,
  daysBefore = 3
): Promise<{
  reminders: ReminderMap;
  scheduled: boolean;
  summary: string;
}> {
  if (Platform.OS === 'web') {
    const current = await getScheduledReminders();
    return {
      reminders: current,
      scheduled: false,
      summary: 'Device reminders run on iOS/Android; use Email Alerts on web',
    };
  }

  const current = await getScheduledReminders();

  if (current[item.id]) {
    try {
      await Notifications.cancelScheduledNotificationAsync(current[item.id]);
    } catch {
      // Ignore if notification already fired or was cleared by OS
    }
    const next = { ...current };
    delete next[item.id];
    await saveScheduledReminders(next);
    return {
      reminders: next,
      scheduled: false,
      summary: 'Deadline reminder removed',
    };
  }

  const granted = await ensureNotificationPermission();
  if (!granted) {
    throw new Error('Notification permission denied');
  }

  const info = getDeadlineInfo(item.deadline);
  const now = new Date();
  let triggerDate: Date;
  let summary: string;

  if (info.targetDate && info.daysLeft !== null && info.daysLeft > daysBefore) {
    triggerDate = new Date(info.targetDate);
    triggerDate.setDate(triggerDate.getDate() - daysBefore);
    triggerDate.setHours(9, 0, 0, 0);
    summary = `Reminder set for ${triggerDate.toDateString()}`;
  } else if (info.targetDate && info.daysLeft !== null && info.daysLeft >= 0) {
    triggerDate = new Date(now.getTime() + 60 * 1000);
    summary = 'Deadline is near — reminder set for 1 min from now';
  } else {
    triggerDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    summary = 'Follow-up reminder set for tomorrow';
  }

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Deadline Reminder: ${item.title}`,
      body: `${item.organization}${item.deadline ? ` · Deadline: ${item.deadline}` : ''}`,
      data: { opportunityId: item.id, apply_url: item.apply_url },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });

  const next = { ...current, [item.id]: notificationId };
  await saveScheduledReminders(next);
  return { reminders: next, scheduled: true, summary };
}

/**
 * Fires a 3-second local notification so the user can test alerts immediately in Expo Go.
 */
export async function sendTestReminderNotification(): Promise<void> {
  const granted = await ensureNotificationPermission();
  if (!granted) {
    throw new Error('Notification permission denied');
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'OpportunityHub Alert Active',
      body: 'You will receive local deadline reminders right here on your device!',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });
}
