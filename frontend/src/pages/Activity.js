import React, { useState, useEffect, useCallback } from 'react';
import PageContainer from '../components/layout/PageContainer';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ActivityDetailModal from '../components/ui/ActivityDetailModal';
import { getActivities, getCourses } from '../services/api';
import './Activity.css';

const Activity = () => {
  const [summary, setSummary] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [statusFilter, setStatusFilter] = useState('All');
  const [courseFilter, setCourseFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  // Selected activity for modal
  const [selectedActivity, setSelectedActivity] = useState(null);

  // ── Fetch courses for filter dropdown ─────────────────────────────────────
  useEffect(() => {
    const loadCourses = async () => {
      try {
        const cList = await getCourses(true);
        setCourses(cList || []);
      } catch (err) {
        console.error('Failed to load courses for filter:', err);
      }
    };
    loadCourses();
  }, []);

  // ── Fetch activities with filters ─────────────────────────────────────────
  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        sort: sortOrder,
      };
      if (statusFilter !== 'All') params.status = statusFilter;
      if (courseFilter) params.courseId = courseFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const data = await getActivities(params);
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load activity history.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, courseFilter, fromDate, toDate, sortOrder]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleResetFilters = () => {
    setStatusFilter('All');
    setCourseFilter('');
    setFromDate('');
    setToDate('');
    setSortOrder('desc');
  };

  // Group activities by date string
  const groupedActivities = (summary?.activities || []).reduce((acc, item) => {
    const dKey = item.eventDate || 'Unknown Date';
    (acc[dKey] = acc[dKey] || []).push(item);
    return acc;
  }, {});

  const formatDateHeader = (dateStr) => {
    if (!dateStr || dateStr === 'Unknown Date') return 'Recent Activity';
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    try {
      const parts = timeStr.split(':');
      const hours = parseInt(parts[0], 10);
      const minutes = parts[1];
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedHours = hours % 12 || 12;
      return `${formattedHours}:${minutes} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  return (
    <PageContainer>
      {/* ── Page Header ────────────────────────────────────────── */}
      <div className="activity-header">
        <div>
          <h2 className="activity-header__title">Activity History</h2>
          <p className="activity-header__sub">
            Real-time audit log of all completed tasks and missed accountability reasons
          </p>
        </div>

        <div className="activity-header__actions">
          <Button variant="secondary" size="sm" onClick={fetchActivities} icon="🔄">
            Refresh
          </Button>
        </div>
      </div>

      {/* ── Summary Stats ──────────────────────────────────────── */}
      <div className="activity-summary">
        <div className="activity-summary__item activity-summary__item--completed">
          <span className="activity-summary__num">{summary?.totalCompleted || 0}</span>
          <span className="activity-summary__label">Completed Tasks</span>
        </div>
        <div className="activity-summary__item activity-summary__item--missed">
          <span className="activity-summary__num">{summary?.totalMissed || 0}</span>
          <span className="activity-summary__label">Missed Records</span>
        </div>
        <div className="activity-summary__item">
          <span className="activity-summary__num">
            {Math.floor((summary?.totalMinutes || 0) / 60)}h {(summary?.totalMinutes || 0) % 60}m
          </span>
          <span className="activity-summary__label">Study Time Completed</span>
        </div>
      </div>

      {/* ── Filter Toolbar ─────────────────────────────────────── */}
      <div className="act-toolbar">
        {/* Status Filter Buttons */}
        <div className="courses-filters" style={{ marginBottom: 0 }}>
          {['All', 'COMPLETED', 'MISSED'].map((f) => (
            <button
              key={f}
              className={`courses-filter-btn ${statusFilter === f ? 'courses-filter-btn--active' : ''}`}
              onClick={() => setStatusFilter(f)}
            >
              {f === 'All' ? 'All Activities' : f === 'COMPLETED' ? '✓ Completed' : '⚠️ Missed'}
            </button>
          ))}
        </div>

        {/* Course Filter */}
        <div className="act-filter-item">
          <select
            className="cf-input cf-select act-select"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range */}
        <div className="act-date-range">
          <input
            type="date"
            className="cf-input act-date-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            title="From Date"
          />
          <span className="act-date-sep">to</span>
          <input
            type="date"
            className="cf-input act-date-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            title="To Date"
          />
        </div>

        {/* Sort Order */}
        <div className="act-filter-item">
          <select
            className="cf-input cf-select act-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </div>

        {(statusFilter !== 'All' || courseFilter || fromDate || toDate || sortOrder !== 'desc') && (
          <Button variant="ghost" size="sm" onClick={handleResetFilters}>
            Clear Filters
          </Button>
        )}
      </div>

      {/* ── Loading Skeleton ───────────────────────────────────── */}
      {loading && (
        <div className="activity-loading">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: '110px', borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      )}

      {/* ── Error State ────────────────────────────────────────── */}
      {error && !loading && (
        <div className="courses-error">
          <div className="courses-error__icon">⚠️</div>
          <h3>Failed to Load Activity Log</h3>
          <p>{error}</p>
          <Button variant="primary" onClick={fetchActivities}>
            Retry
          </Button>
        </div>
      )}

      {/* ── Timeline Grouped List ──────────────────────────────── */}
      {!loading && !error && (
        <div className="activity-timeline">
          {Object.keys(groupedActivities).length > 0 ? (
            Object.keys(groupedActivities).map((dateKey) => (
              <div key={dateKey} className="activity-group">
                <div className="activity-group__date-header">
                  <span className="activity-group__date">{formatDateHeader(dateKey)}</span>
                  <span className="activity-group__count">
                    {groupedActivities[dateKey].length} event{groupedActivities[dateKey].length !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="activity-group__items">
                  {groupedActivities[dateKey].map((item) => {
                    const isDone = item.type === 'COMPLETED';

                    return (
                      <div
                        key={`${item.type}-${item.id}`}
                        className={`activity-item activity-item--${isDone ? 'completed' : 'missed'}`}
                        onClick={() => setSelectedActivity(item)}
                        title="Click to view details"
                      >
                        <div className={`activity-item__icon activity-item__icon--${isDone ? 'completed' : 'missed'}`}>
                          {isDone ? '✓' : '⚠️'}
                        </div>

                        <div className="activity-item__body">
                          <div className="activity-item__course-label">
                            <span className="act-course-name">{item.courseName}</span>
                            <span className="act-day-num">· Day {item.dayNumber}</span>
                            <span className="act-category-pill">{item.category}</span>
                          </div>

                          <div className="activity-item__topic">{item.taskName}</div>

                          {!isDone && item.missedReason && (
                            <div className="act-missed-preview">
                              <strong>Reason:</strong> {item.missedReason}
                              {item.missedNote && <span> — "{item.missedNote}"</span>}
                            </div>
                          )}
                        </div>

                        <div className="activity-item__meta">
                          <Badge variant={isDone ? 'completed' : 'missed'} dot size="sm">
                            {isDone ? 'Completed' : 'Missed'}
                          </Badge>
                          <span className="activity-item__time">
                            {isDone && item.completedTime ? `✓ ${formatTime(item.completedTime)}` : `⏱ ${item.estimatedDurationMinutes}m`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="activity-empty">
              <span style={{ fontSize: '2.5rem' }}>📝</span>
              <h3>No Activity Records Found</h3>
              <p>No completed or missed tasks match the selected filters.</p>
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── Activity Details Modal ─────────────────────────────── */}
      <ActivityDetailModal
        isOpen={!!selectedActivity}
        onClose={() => setSelectedActivity(null)}
        activity={selectedActivity}
      />
    </PageContainer>
  );
};

export default Activity;
