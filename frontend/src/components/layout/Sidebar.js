import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

const navItems = [
  { path: '/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/courses',   icon: '📚', label: 'Courses' },
  { path: '/calendar',  icon: '📅', label: 'Calendar' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
  { path: '/activity',  icon: '📝', label: 'Activity' },
  { path: '/archive',   icon: '📦', label: 'Archive' },
  { path: '/settings',  icon: '⚙️', label: 'Settings' },
];

const Sidebar = ({ collapsed, onToggle, mobileOpen, onCloseMobile, className = '' }) => {
  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${mobileOpen ? 'sidebar--mobile-open' : ''} ${className}`}>
      {/* Logo */}
      <div className="sidebar__logo">
        <div className="sidebar__logo-icon">📖</div>
        {!collapsed && (
          <div className="sidebar__logo-text">
            <span className="sidebar__logo-title">LearnTrack</span>
            <span className="sidebar__logo-sub">Personal Planner</span>
          </div>
        )}
        {mobileOpen && (
          <button
            type="button"
            className="sidebar__mobile-close"
            onClick={onCloseMobile}
            aria-label="Close menu"
          >
            ✕
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar__nav">
        <p className="sidebar__section-label">{!collapsed && 'MENU'}</p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => {
              if (window.innerWidth <= 768 && onCloseMobile) {
                onCloseMobile();
              }
            }}
            className={({ isActive }) =>
              `sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`
            }
          >
            <span className="sidebar__nav-icon">{item.icon}</span>
            {!collapsed && <span className="sidebar__nav-label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar__footer">
        <button className="sidebar__toggle" onClick={onToggle} aria-label="Toggle sidebar">
          {collapsed ? '→' : '←'}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
