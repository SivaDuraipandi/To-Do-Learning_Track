import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import './Header.css';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/courses':   'Courses',
  '/calendar':  'Calendar',
  '/analytics': 'Analytics',
  '/activity':  'Activity',
  '/settings':  'Settings',
};

const Header = ({ onMenuToggle, sidebarCollapsed }) => {
  const location = useLocation();
  const navigate = useNavigate();


  // ── Theme State (Dark / Light) ──────────────────────────
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('app-theme') || 'dark';
  });

  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setScrollProgress(progress);
      } else {
        setScrollProgress(0);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const {
    headerNotifications: notifications,
    markHeaderAsRead: markAllAsRead,
    removeHeaderNotification: removeToastHeader,
    clearAllHeaderNotifications,
  } = useToast();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifCategoryFilter, setNotifCategoryFilter] = useState('All');
  const notifRef = useRef(null);

  const unreadCount = notifications ? notifications.filter((n) => n.unread).length : 0;

  const filteredNotifications = notifications ? notifications.filter((n) => {
    if (notifCategoryFilter === 'All') return true;
    return (n.category || '').toLowerCase() === notifCategoryFilter.toLowerCase();
  }) : [];

  const removeNotification = (id, e) => {
    e.stopPropagation();
    if (removeToastHeader) removeToastHeader(id);
  };

  const handleNotifClick = (n) => {
    if (n.actionLink) {
      navigate(n.actionLink);
      setNotifOpen(false);
    }
  };

  // Click outside to close notification dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Resolve title — handle dynamic routes like /courses/:id
  const pathKey = Object.keys(pageTitles).find((k) =>
    location.pathname === k || location.pathname.startsWith(k + '/')
  );
  const title = pageTitles[pathKey] || 'LearnTrack';
  const isCourseDetail = location.pathname.startsWith('/courses/') && location.pathname !== '/courses';

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <header
      className="app-header"
      style={{ left: sidebarCollapsed ? '64px' : 'var(--sidebar-width)' }}
    >
      <div className="app-header__left">
        <button className="app-header__menu-btn" onClick={onMenuToggle} aria-label="Toggle menu">
          ☰
        </button>
        <div>
          <h1 className="app-header__title">{title}</h1>
          {isCourseDetail && (
            <p className="app-header__breadcrumb">
              <span style={{ cursor: 'pointer' }} onClick={() => navigate('/courses')}>Courses</span> / Details
            </p>
          )}
        </div>
      </div>

      <div className="app-header__right">
        <span className="app-header__date">{dateStr}</span>

        {/* ── Dark / Light Mode Toggle Button ──────────────── */}
        <button
          className="app-header__icon-btn app-header__theme-btn"
          onClick={toggleTheme}
          aria-label="Toggle dark/light theme"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* ── Notification Dropdown ────────────────────────── */}
        <div className="app-header__notif-wrap" ref={notifRef}>
          <button
            className={`app-header__icon-btn ${notifOpen ? 'app-header__icon-btn--active' : ''}`}
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            title="Notifications"
          >
            🔔
            {unreadCount > 0 && (
              <span className="app-header__notif-badge">{unreadCount}</span>
            )}
          </button>

          {notifOpen && (
            <div className="notif-dropdown fade-in">
              <div className="notif-dropdown__header">
                <div className="notif-dropdown__title-row">
                  <h4 className="notif-dropdown__title">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="notif-dropdown__pill">{unreadCount} new</span>
                  )}
                </div>
                <div className="notif-dropdown__header-actions">
                  {unreadCount > 0 && (
                    <button className="notif-dropdown__mark-read" onClick={markAllAsRead}>
                      ✓ Read all
                    </button>
                  )}
                  {notifications && notifications.length > 0 && (
                    <button className="notif-dropdown__mark-read" onClick={clearAllHeaderNotifications} style={{ color: 'var(--text-muted)' }}>
                      🗑 Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Category Filter Chips */}
              <div className="notif-dropdown__filters">
                {['All', 'Study', 'Missed', 'Streak', 'System'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`notif-filter-chip ${notifCategoryFilter.toLowerCase() === cat.toLowerCase() ? 'notif-filter-chip--active' : ''}`}
                    onClick={() => setNotifCategoryFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="notif-dropdown__list">
                {filteredNotifications.length > 0 ? (
                  filteredNotifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notif-item ${n.unread ? 'notif-item--unread' : ''} ${n.actionLink ? 'notif-item--clickable' : ''}`}
                      onClick={() => handleNotifClick(n)}
                    >
                      <div className="notif-item__body">
                        <div className="notif-item__title-row">
                          <span className="notif-item__title">{n.title}</span>
                          <span className="notif-item__time">{n.time}</span>
                        </div>
                        <p className="notif-item__desc">{n.msg || n.message}</p>
                      </div>
                      <button
                        className="notif-item__close"
                        onClick={(e) => removeNotification(n.id, e)}
                        title="Dismiss"
                        aria-label="Dismiss notification"
                      >
                        ×
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="notif-dropdown__empty">
                    <span>✨</span>
                    <p>No notifications</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Settings Button (routes to /settings) ────────── */}
        <button
          className="app-header__icon-btn app-header__settings-btn"
          onClick={() => navigate('/settings')}
          aria-label="Settings"
          title="Open Settings"
        >
          ⚙️
        </button>
      </div>

      {/* ── Scroll Progress Indicator ─────────────────────── */}
      <div
        className="app-header__scroll-progress"
        style={{ width: `${scrollProgress}%` }}
      />
    </header>
  );
};

export default Header;
