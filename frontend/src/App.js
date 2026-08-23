import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { initClickRipple, initCircularFavicon } from './utils/interactiveEffects';
import { ToastProvider } from './context/ToastContext';

// Layout
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';

// Pages
import Dashboard   from './pages/Dashboard';
import Courses     from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import Calendar    from './pages/Calendar';
import Analytics   from './pages/Analytics';
import Activity    from './pages/Activity';
import Archive     from './pages/Archive';
import Settings    from './pages/Settings';

// Styles
import './styles/globals.css';
import './App.css';

function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    initClickRipple();
    initCircularFavicon();

    try {
      const s = localStorage.getItem('app-settings');
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed.compactView) {
          document.body.classList.add('compact-view');
        }
      }
    } catch {}
  }, []);

  const handleSidebarToggle = () => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        {/* Mobile overlay */}
        {mobileSidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={handleSidebarToggle}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          className={mobileSidebarOpen ? 'sidebar--mobile-open' : ''}
        />

        {/* Main content area */}
        <div
          className="app-main"
          style={{
            marginLeft: sidebarCollapsed ? '64px' : 'var(--sidebar-width)',
          }}
        >
          <Header
            onMenuToggle={handleSidebarToggle}
            sidebarCollapsed={sidebarCollapsed}
          />

          <Routes>
            <Route path="/"                 element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard"        element={<Dashboard />} />
            <Route path="/courses"          element={<Courses />} />
            <Route path="/courses/:courseId" element={<CourseDetail />} />
            <Route path="/calendar"         element={<Calendar />} />
            <Route path="/analytics"        element={<Analytics />} />
            <Route path="/activity"         element={<Activity />} />
            <Route path="/archive"          element={<Archive />} />
            <Route path="/settings"         element={<Settings />} />
            {/* 404 fallback */}
            <Route path="*"                 element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
