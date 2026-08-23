import { getDashboardSummary } from './api';

/**
 * Helper to convert 12-hour or 24-hour string to standard 12-hour "hh:mm A" format
 */
export const normalizeTo12Hour = (timeStr) => {
  if (!timeStr) return '08:00 AM';
  const trimmed = timeStr.trim();

  // If already in 12hr format with AM/PM
  if (trimmed.toLowerCase().includes('am') || trimmed.toLowerCase().includes('pm')) {
    const parts = trimmed.split(/\s+/);
    const timeParts = parts[0].split(':');
    const h = String(parseInt(timeParts[0], 10)).padStart(2, '0');
    const m = String(parseInt(timeParts[1] || '0', 10)).padStart(2, '0');
    const ampm = parts[1].toUpperCase();
    return `${h}:${m} ${ampm}`;
  }

  // If in 24hr format "HH:mm"
  const [h24Str, mStr] = trimmed.split(':');
  let h24 = parseInt(h24Str, 10);
  if (isNaN(h24)) h24 = 8;
  const m = String(parseInt(mStr || '0', 10)).padStart(2, '0');
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  return `${String(h12).padStart(2, '0')}:${m} ${ampm}`;
};

/**
 * Get current local time formatted as "hh:mm A" (e.g. "08:00 AM")
 */
export const getCurrent12HourTime = () => {
  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
};

/**
 * Background Alert & Reminder Engine
 * Runs periodically to check reminder times, streaks, and missed task accountability
 */
export const initAlertScheduler = (showToast) => {
  if (typeof window === 'undefined' || !showToast) return () => {};

  const checkScheduledAlerts = async () => {
    let settings = {};
    try {
      const s = localStorage.getItem('app-settings');
      if (s) settings = JSON.parse(s);
    } catch {}

    const todayStr = new Date().toISOString().slice(0, 10);
    const currentTime12 = getCurrent12HourTime();

    // ── 1. Daily Study Reminder Check ──────────────────────────────
    if (settings.notifications !== false) {
      const userReminder12 = normalizeTo12Hour(settings.reminderTime || '08:00 AM');
      const lastReminderDate = sessionStorage.getItem('last_reminder_fired_date');

      if (currentTime12 === userReminder12 && lastReminderDate !== todayStr) {
        sessionStorage.setItem('last_reminder_fired_date', todayStr);
        showToast(
          'Time for your scheduled daily study session! 📚',
          'info',
          'Study Reminder ⏰',
          8000,
          '/courses',
          'Open Courses'
        );
      }
    }

    // ── 2. Streak & Accountability Check ───────────────────────────
    if (settings.streakAlerts !== false || settings.missedAlerts !== false) {
      try {
        const lastSummaryCheck = sessionStorage.getItem('last_summary_alert_date');
        if (lastSummaryCheck !== todayStr) {
          const summary = await getDashboardSummary();

          // Streak Warning Alert (if user has pending tasks today)
          if (
            settings.streakAlerts !== false &&
            summary?.todayTasksCount > 0 &&
            summary?.todayCompletedDaysCount === 0
          ) {
            sessionStorage.setItem('last_summary_alert_date', todayStr);
            showToast(
              `Keep your ${summary.streak || 0}-day streak active! You have tasks planned for today.`,
              'warning',
              'Streak Alert 🔥',
              7500,
              '/dashboard',
              'View Today'
            );
          } else if (
            settings.missedAlerts !== false &&
            summary?.missedTasksCount > 0
          ) {
            sessionStorage.setItem('last_summary_alert_date', todayStr);
            showToast(
              `You have ${summary.missedTasksCount} missed task(s) requiring accountability review.`,
              'warning',
              'Accountability Alert ⚠️',
              7500,
              '/analytics',
              'Review Missed'
            );
          }
        }
      } catch {
        // Suppress network errors quietly during background checks
      }
    }
  };

  // Run initial check after 2 seconds
  const initTimeout = setTimeout(checkScheduledAlerts, 2000);

  // Poll every 30 seconds for reminder time match
  const intervalId = setInterval(checkScheduledAlerts, 30000);

  return () => {
    clearTimeout(initTimeout);
    clearInterval(intervalId);
  };
};
