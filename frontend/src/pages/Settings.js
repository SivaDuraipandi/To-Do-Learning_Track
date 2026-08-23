import React, { useState, useRef } from 'react';
import PageContainer from '../components/layout/PageContainer';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import { getCourses, getCourseProgressDetail } from '../services/api';
import { normalizeTo12Hour } from '../services/alertScheduler';
import './Settings.css';

const DEFAULT_SETTINGS = {
  notifications: true,
  audioChime: true,
  streakAlerts: true,
  missedAlerts: true,
  toastDuration: 4500,
  theme: 'dark',
  interactiveEffects: true,
  compactView: false,
  reminderTime: '08:00 AM',
  autoScrollToday: true,
};

const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

const Settings = () => {
  const { showToast, clearAllHeaderNotifications } = useToast();
  const fileInputRef = useRef(null);

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('app-settings');
      const currentTheme = localStorage.getItem('app-theme') || 'dark';
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          reminderTime: normalizeTo12Hour(parsed.reminderTime || '08:00 AM'),
          theme: currentTheme,
        };
      }
      return { ...DEFAULT_SETTINGS, theme: currentTheme };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [backupLoading, setBackupLoading] = useState(false);

  // Parse current 12hr reminderTime into hour, minute, ampm
  const currentReminder12 = normalizeTo12Hour(settings.reminderTime || '08:00 AM');
  const [timePart, periodPart] = currentReminder12.split(' ');
  const [currentH, currentM] = timePart.split(':');

  const handleTimeChange = (newH, newM, newPeriod) => {
    const formatted = `${newH || currentH}:${newM || currentM} ${newPeriod || periodPart}`;
    set('reminderTime', formatted);
  };

  const handleThemeChange = (newTheme) => {
    set('theme', newTheme);
    const activeTheme =
      newTheme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : newTheme;
    document.documentElement.setAttribute('data-theme', activeTheme);
    localStorage.setItem('app-theme', activeTheme);
  };

  const toggle = (key) => setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  const set = (key, val) => setSettings((prev) => ({ ...prev, [key]: val }));

  const handleSave = () => {
    try {
      localStorage.setItem('app-settings', JSON.stringify(settings));
      localStorage.setItem('app-theme', settings.theme);

      // Apply compact view class
      if (settings.compactView) {
        document.body.classList.add('compact-view');
      } else {
        document.body.classList.remove('compact-view');
      }

      showToast('Settings saved! ✅', 'success');
    } catch {
      showToast('Failed to save settings', 'error');
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    document.documentElement.setAttribute('data-theme', 'dark');
    document.body.classList.remove('compact-view');
    localStorage.setItem('app-theme', 'dark');
    localStorage.setItem('app-settings', JSON.stringify(DEFAULT_SETTINGS));
    showToast('Settings reset! 🔄', 'success');
  };

  // Clear Header Notification History
  const handleClearNotifications = () => {
    if (clearAllHeaderNotifications) {
      clearAllHeaderNotifications();
      showToast('Notification history cleared! 🗑️', 'success');
    }
  };

  // Export Planner Backup (JSON)
  const handleExportBackup = async () => {
    try {
      setBackupLoading(true);
      const allCourses = await getCourses(true);
      const detailedCourses = await Promise.all(
        (allCourses || []).map(async (c) => {
          try {
            const detail = await getCourseProgressDetail(c.id);
            return detail;
          } catch {
            return c;
          }
        })
      );

      const backupData = {
        app: 'LearnTrack',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        settings,
        courses: detailedCourses,
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `learntrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a);

      showToast('Backup exported! 📥', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed', 'error');
    } finally {
      setBackupLoading(false);
    }
  };

  // Import Backup (JSON)
  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        if (!json.app) {
          throw new Error('Invalid LearnTrack backup file');
        }

        if (json.settings) {
          setSettings((prev) => ({ ...prev, ...json.settings }));
          localStorage.setItem(
            'app-settings',
            JSON.stringify({ ...settings, ...json.settings })
          );
        }

        showToast('Backup loaded! ✅', 'success');
      } catch (err) {
        showToast(err.message || 'Import failed', 'error');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const Toggle = ({ label, desc, settingKey }) => (
    <div className="settings-toggle-row">
      <div className="settings-toggle-info">
        <span className="settings-toggle-label">{label}</span>
        {desc && <span className="settings-toggle-desc">{desc}</span>}
      </div>
      <button
        type="button"
        className={`settings-toggle-btn ${settings[settingKey] ? 'settings-toggle-btn--on' : ''}`}
        onClick={() => toggle(settingKey)}
        aria-label={label}
      >
        <span className="settings-toggle-knob" />
      </button>
    </div>
  );

  return (
    <PageContainer>
      <div className="settings-header">
        <h2 className="settings-header__title">Settings & Preferences</h2>
        <p className="settings-header__sub">
          Configure real-time notifications, 12-hour study reminders, themes, and planner data backups.
        </p>
      </div>

      <div className="settings-layout">
        {/* 1. Notifications & Alerts */}
        <Card className="settings-card">
          <div className="settings-card-header">
            <div>
              <h3 className="settings-section-title">🔔 Notifications & Alerts</h3>
              <p className="settings-section-desc">
                Configure pop-up alerts, audio chimes, and notification timers.
              </p>
            </div>
            <div className="settings-card-actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearNotifications}
                icon="🗑️"
              >
                Clear History
              </Button>
            </div>
          </div>

          <div className="settings-rows">
            <Toggle
              label="Floating Pop-Up Alerts"
              desc="Display top-center toggle capsule alerts when actions occur"
              settingKey="notifications"
            />
            <Toggle
              label="Web Audio Alert Chimes"
              desc="Play a subtle synthesized chime when receiving a notification"
              settingKey="audioChime"
            />
            <Toggle
              label="Streak & Accountability Alerts"
              desc="Warn when daily streak is at risk or missed tasks require logging"
              settingKey="streakAlerts"
            />

            <div className="settings-field" style={{ marginTop: 'var(--space-3)' }}>
              <label className="settings-field-label">Pop-Up Auto-Dismiss Timer</label>
              <div className="settings-duration-options">
                {[
                  { val: 3000, label: '⚡ Fast (3s)', desc: 'Quick dismiss' },
                  { val: 4500, label: '⏱ Standard (4.5s)', desc: 'Recommended' },
                  { val: 8000, label: '🛋 Relaxed (8s)', desc: 'Longer reading' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    className={`settings-duration-btn ${settings.toastDuration === opt.val ? 'settings-duration-btn--active' : ''}`}
                    onClick={() => set('toastDuration', opt.val)}
                  >
                    <span className="settings-duration-label">{opt.label}</span>
                    <span className="settings-duration-sub">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* 2. Study Routine & 12-Hour Reminder */}
        <Card className="settings-card">
          <div className="settings-card-header">
            <div>
              <h3 className="settings-section-title">⏰ Study Routine & Daily Reminder</h3>
              <p className="settings-section-desc">
                Set your preferred 12-hour reminder time with AM / PM schedule.
              </p>
            </div>
          </div>

          <div className="settings-rows">
            <div className="settings-field">
              <label className="settings-field-label">
                Daily Study Reminder (12-Hour AM/PM)
              </label>
              <div className="settings-12hr-picker">
                {/* Hour Select */}
                <select
                  className="cf-input cf-select settings-time-select"
                  value={currentH}
                  onChange={(e) => handleTimeChange(e.target.value, currentM, periodPart)}
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>

                <span className="settings-time-colon">:</span>

                {/* Minute Select */}
                <select
                  className="cf-input cf-select settings-time-select"
                  value={currentM}
                  onChange={(e) => handleTimeChange(currentH, e.target.value, periodPart)}
                >
                  {MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                {/* AM / PM Toggle Buttons */}
                <div className="settings-ampm-group">
                  <button
                    type="button"
                    className={`settings-ampm-btn ${periodPart === 'AM' ? 'settings-ampm-btn--active' : ''}`}
                    onClick={() => handleTimeChange(currentH, currentM, 'AM')}
                  >
                    AM
                  </button>
                  <button
                    type="button"
                    className={`settings-ampm-btn ${periodPart === 'PM' ? 'settings-ampm-btn--active' : ''}`}
                    onClick={() => handleTimeChange(currentH, currentM, 'PM')}
                  >
                    PM
                  </button>
                </div>
              </div>
              <span className="settings-field-hint">
                Active Schedule: <strong>{currentReminder12}</strong> (automated top capsule alert with chime)
              </span>
            </div>

            <Toggle
              label="Auto-Scroll to Today's Day Plan"
              desc="Automatically scroll to the current active day when opening a course"
              settingKey="autoScrollToday"
            />
          </div>
        </Card>

        {/* 3. Appearance & Interactivity */}
        <Card className="settings-card">
          <h3 className="settings-section-title">🎨 Appearance & Display</h3>
          <p className="settings-section-desc">
            Choose your color theme and UI animation preferences.
          </p>

          <div className="settings-theme-options">
            {[
              { key: 'dark', label: '🌑 Dark', desc: 'Warm dark theme' },
              { key: 'light', label: '☀️ Light', desc: 'Crisp clean theme' },
              { key: 'system', label: '💻 System', desc: 'Follow OS preference' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`settings-theme-btn ${settings.theme === t.key ? 'settings-theme-btn--active' : ''}`}
                onClick={() => handleThemeChange(t.key)}
              >
                <span className="settings-theme-label">{t.label}</span>
                <span className="settings-theme-desc">{t.desc}</span>
              </button>
            ))}
          </div>

          <div className="settings-rows" style={{ marginTop: 'var(--space-4)' }}>
            <Toggle
              label="Interactive Click Waves & Particles"
              desc="Enable smooth ripple clicks and confetti bursts upon completing tasks"
              settingKey="interactiveEffects"
            />
            <Toggle
              label="Compact Density Mode"
              desc="Tighter padding and card spacing for higher information density"
              settingKey="compactView"
            />
          </div>
        </Card>

        {/* 4. Backup & Data Management */}
        <Card className="settings-card">
          <h3 className="settings-section-title">💾 Backup & Data Management</h3>
          <p className="settings-section-desc">
            Export your entire planner structure (courses, days, tasks, and notes) or restore from a backup.
          </p>

          <div className="settings-backup-box">
            <div className="settings-backup-item">
              <div className="settings-backup-info">
                <span className="settings-backup-title">📥 Export Backup (JSON)</span>
                <span className="settings-backup-desc">
                  Download a full structured JSON file with all your courses, day plans, tasks, notes, and accountability logs.
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportBackup}
                disabled={backupLoading}
                icon="📥"
              >
                {backupLoading ? 'Exporting...' : 'Export Backup'}
              </Button>
            </div>

            <div className="settings-backup-item">
              <div className="settings-backup-info">
                <span className="settings-backup-title">📤 Restore / Import Backup</span>
                <span className="settings-backup-desc">
                  Import a previously exported JSON backup to inspect and sync your configuration.
                </span>
              </div>
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept=".json,application/json"
                  onChange={handleImportBackup}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  icon="📤"
                >
                  Import File
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Save & Reset Actions (Spans full grid width) */}
        <div className="settings-actions settings-actions--full">
          <span className="settings-actions__note">
            💡 Changes are saved locally and synced across your browser session.
          </span>
          <div className="settings-actions__btns">
            <Button variant="ghost" onClick={handleReset} icon="🔄">
              Reset Defaults
            </Button>
            <Button variant="primary" onClick={handleSave} icon="💾">
              Save Settings
            </Button>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default Settings;
