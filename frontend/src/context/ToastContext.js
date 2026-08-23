import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import ToastContainer from '../components/ui/ToastContainer';
import { initAlertScheduler } from '../services/alertScheduler';

const ToastContext = createContext(null);

export const playNotificationChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio autoplay restrictions gracefully
  }
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [headerNotifications, setHeaderNotifications] = useState([
    {
      id: 1,
      title: 'Welcome to LearnTrack!',
      msg: 'Start by tracking your day-wise study schedule across your active courses.',
      time: 'Just now',
      type: 'info',
      category: 'System',
      unread: true,
    },
    {
      id: 2,
      title: 'Daily Accountability Active 📚',
      msg: 'Automated past missed tracking ensures you stay consistent.',
      time: '1h ago',
      type: 'success',
      category: 'Study',
      unread: true,
    },
    {
      id: 3,
      title: 'Streak Reminder 🔥',
      msg: 'Complete a task today to keep your day streak active!',
      time: '2h ago',
      type: 'warning',
      category: 'Streak',
      unread: true,
    },
  ]);

  const showToast = useCallback((msg, type = 'success', title = null, duration = null, actionLink = null, actionText = null) => {
    let settings = {};
    try {
      const s = localStorage.getItem('app-settings');
      if (s) settings = JSON.parse(s);
    } catch {}

    const id = Date.now() + Math.random();
    const defaultTitle =
      type === 'success' ? 'Success' :
      type === 'warning' ? 'Alert' :
      type === 'error' ? 'Notice' : 'Info';

    const effectiveDuration = duration || (settings.toastDuration ? Number(settings.toastDuration) : 4500);

    const newToast = {
      id,
      msg,
      title: title || defaultTitle,
      type,
      duration: effectiveDuration,
      actionLink,
      actionText,
      createdAt: Date.now(),
    };

    // Play subtle synthesized audio chime if enabled (default true)
    if (settings.audioChime !== false) {
      playNotificationChime();
    }

    // Add to top-center pop-up queue if popup notifications enabled (default true)
    if (settings.notifications !== false) {
      setToasts((prev) => [newToast, ...prev.slice(0, 3)]);
    }

    // Also record in Header Bell notification dropdown list
    const newHeaderNotif = {
      id,
      title: title || defaultTitle,
      msg,
      time: 'Just now',
      type,
      category: type === 'warning' ? 'Missed' : type === 'success' ? 'Study' : 'System',
      actionLink,
      unread: true,
    };
    setHeaderNotifications((prev) => [newHeaderNotif, ...prev.slice(0, 24)]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markHeaderAsRead = useCallback(() => {
    setHeaderNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const removeHeaderNotification = useCallback((id) => {
    setHeaderNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAllHeaderNotifications = useCallback(() => {
    setHeaderNotifications([]);
  }, []);

  // Initialize automated background reminder & alert scheduler
  useEffect(() => {
    const cleanup = initAlertScheduler(showToast);
    return cleanup;
  }, [showToast]);

  return (
    <ToastContext.Provider
      value={{
        showToast,
        removeToast,
        headerNotifications,
        markHeaderAsRead,
        removeHeaderNotification,
        clearAllHeaderNotifications,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export default ToastContext;
