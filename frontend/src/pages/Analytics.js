import React, { useState, useEffect, useCallback } from 'react';
import PageContainer from '../components/layout/PageContainer';
import StatCard from '../components/ui/StatCard';
import ProgressBar from '../components/ui/ProgressBar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { getAnalyticsOverview, getCourses } from '../services/api';
import './Analytics.css';

const TIMEFRAMES = [
  { id: 'this_week',  label: 'This Week' },
  { id: 'last_week',  label: 'Last Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'all',        label: 'Last 30 Days' },
];

const Analytics = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [timeframe, setTimeframe] = useState('this_week');
  const [selectedCourseId, setSelectedCourseId] = useState('');

  // ── Fetch course list for dropdown ───────────────────────────────────────
  useEffect(() => {
    const loadCourses = async () => {
      try {
        const list = await getCourses(true);
        setCourses(list || []);
      } catch (err) {
        console.error('Failed to load courses for analytics dropdown:', err);
      }
    };
    loadCourses();
  }, []);

  // ── Fetch Analytics Data ──────────────────────────────────────────────────
  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        timeframe,
      };
      if (selectedCourseId) {
        params.courseId = selectedCourseId;
      }
      const res = await getAnalyticsOverview(params);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [timeframe, selectedCourseId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <PageContainer>
        <div className="analytics-loading">
          <div className="skeleton" style={{ height: '70px', borderRadius: 'var(--radius-xl)' }} />
          <div className="page-grid-4" style={{ margin: 'var(--space-6) 0' }}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: '95px', borderRadius: 'var(--radius-lg)' }} />
            ))}
          </div>
          <div className="skeleton" style={{ height: '300px', borderRadius: 'var(--radius-xl)' }} />
        </div>
      </PageContainer>
    );
  }

  if (error || !data) {
    return (
      <PageContainer>
        <div className="courses-error">
          <div className="courses-error__icon">⚠️</div>
          <h3>Failed to Load Analytics</h3>
          <p>{error || 'An unexpected error occurred while calculating analytics.'}</p>
          <Button variant="primary" onClick={fetchAnalytics}>
            Retry
          </Button>
        </div>
      </PageContainer>
    );
  }

  const maxBarMinutes = Math.max(
    ...(data.timeframeData?.dayBars?.map((b) => b.minutes) || [0]),
    1
  );

  const isDense = (data.timeframeData?.dayBars?.length || 0) > 10;

  return (
    <PageContainer>
      {/* ── Page Header ────────────────────────────────────────── */}
      <div className="analytics-header">
        <div>
          <h2 className="analytics-header__title">Analytics & Insights</h2>
          <p className="analytics-header__sub">
            Real-time performance metrics, day completion consistency, and accountability analysis
          </p>
        </div>

        {/* Global Toolbar Filters */}
        <div className="analytics-toolbar">
          {/* Timeframe Filter Pills */}
          <div className="courses-filters">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                className={`courses-filter-btn ${timeframe === tf.id ? 'courses-filter-btn--active' : ''}`}
                onClick={() => setTimeframe(tf.id)}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {/* Course Selector Dropdown */}
          <div className="analytics-course-select-wrap">
            <select
              className="cf-input cf-select analytics-select"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <Button variant="secondary" size="sm" onClick={fetchAnalytics} icon="🔄">
            Refresh
          </Button>
        </div>
      </div>

      {/* ── Top Key Metric Cards ───────────────────────────────── */}
      <div className="page-grid-4 analytics-metrics">
        <StatCard
          icon="📅"
          label="Learning Days Complete"
          value={`${data.completedDays || 0} / ${data.totalDays || 0}`}
          sub={`${data.dayCompletionRate || 0}% Day Completion Rate`}
          color="completed"
        />
        <StatCard
          icon="⏱"
          label="Study Time Completed"
          value={`${Math.floor((data.totalMinutesCompleted || 0) / 60)}h ${(data.totalMinutesCompleted || 0) % 60}m`}
          sub={`of ${Math.floor((data.totalMinutesPlanned || 0) / 60)}h planned`}
          color="accent"
        />
        <StatCard
          icon="🔥"
          label="Learning Streak"
          value={`${data.currentStreak || 0} days`}
          sub={`Best Streak: ${data.longestStreak || 0} days`}
          color="warning"
        />
        <StatCard
          icon="📚"
          label="Course Progress"
          value={`${data.completedCourses || 0} / ${data.totalCourses || 0}`}
          sub={`${data.activeCourses || 0} active courses`}
          color="today"
        />
      </div>

      {/* ── Main 2-Column Analytics Layout ─────────────────────── */}
      <div className="analytics-main">
        {/* Left Column */}
        <div className="analytics-left">
          {/* Timeframe Progress Bar Chart */}
          <Card className="analytics-chart-card">
            <div className="section-header">
              <div>
                <h3 className="section-title">
                  📈 {data.timeframeData?.label || 'Timeframe'} Activity
                </h3>
                <p className="section-sub">Daily completed study minutes</p>
              </div>
              <div className="analytics-tf-summary">
                <span className="analytics-tf-pill analytics-tf-pill--done">
                  {data.timeframeData?.tasksCompleted || 0} Done
                </span>
                <span className="analytics-tf-pill analytics-tf-pill--missed">
                  {data.timeframeData?.tasksMissed || 0} Missed
                </span>
                <span className="analytics-tf-pill">
                  {Math.floor((data.timeframeData?.minutesCompleted || 0) / 60)}h {(data.timeframeData?.minutesCompleted || 0) % 60}m
                </span>
              </div>
            </div>

            <div className={`analytics-bar-chart ${isDense ? 'analytics-bar-chart--dense' : ''}`}>
              {data.timeframeData?.dayBars && data.timeframeData.dayBars.length > 0 ? (
                data.timeframeData.dayBars.map((bar) => {
                  const dayNum = bar.date ? parseInt(bar.date.split('-')[2], 10) : '';
                  const displayLabel = isDense ? `${dayNum}` : bar.dayLabel;
                  const formattedDateStr = bar.date
                    ? new Date(bar.date + 'T00:00:00').toLocaleDateString('en-IN', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })
                    : bar.date;

                  return (
                    <div key={bar.date} className="analytics-bar-item">
                      <span className={`analytics-bar-value ${bar.minutes === 0 ? 'analytics-bar-value--zero' : ''}`}>
                        {bar.minutes > 0 ? `${bar.minutes}m` : '0'}
                      </span>
                      <div className="analytics-bar-track">
                        <div
                          className={`analytics-bar-fill ${bar.isToday ? 'analytics-bar-fill--today' : ''}`}
                          style={{ height: `${Math.max((bar.minutes / maxBarMinutes) * 100, bar.minutes > 0 ? 8 : 2)}%` }}
                          title={`${formattedDateStr}: ${bar.minutes} min (${bar.completedTasks} tasks)`}
                        />
                      </div>
                      <span
                        className={`analytics-bar-label ${bar.isToday ? 'analytics-bar-label--today' : ''}`}
                        title={formattedDateStr}
                      >
                        {displayLabel}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="analytics-empty-chart">No activity in this timeframe</div>
              )}
            </div>
          </Card>

          {/* Accountability Reason Analysis ⭐ */}
          <Card className="analytics-accountability-card">
            <div className="section-header" style={{ marginBottom: 'var(--space-3)' }}>
              <div>
                <h3 className="section-title">⚠️ Missed Tasks Accountability</h3>
                <p className="section-sub">Why tasks were missed</p>
              </div>
              <Badge variant="missed">
                {data.reasonAnalysis?.totalMissedLogged || 0} Logged
              </Badge>
            </div>

            {/* Truthful Insight Banner */}
            <div className="analytics-insight-banner">
              <span className="analytics-insight-icon">💡</span>
              <span className="analytics-insight-text">
                {data.reasonAnalysis?.insightText || 'No missed tasks logged yet.'}
              </span>
            </div>

            {/* Reasons Frequency Breakdown */}
            <div className="analytics-reasons-list">
              {data.reasonAnalysis?.reasons && data.reasonAnalysis.reasons.length > 0 ? (
                data.reasonAnalysis.reasons.map((r) => (
                  <div key={r.reason} className="analytics-reason-item">
                    <div className="analytics-reason-header">
                      <span className="analytics-reason-name">{r.reason}</span>
                      <span className="analytics-reason-count">
                        {r.count} ({r.percentage}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={r.percentage}
                      color="var(--color-missed)"
                      height={5}
                    />
                  </div>
                ))
              ) : (
                <p className="analytics-empty-hint">No missed task accountability records found.</p>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="analytics-right">
          {/* Consistency Streak & Monthly Calendar Widget ⭐ */}
          <Card className="analytics-streak-card">
            <div className="section-header" style={{ marginBottom: 'var(--space-3)' }}>
              <div>
                <h3 className="section-title">📅 Learning Calendar & Consistency</h3>
                <p className="section-sub">28-day activity heatmap & streak visualization</p>
              </div>
              <Badge variant="warning">{data.currentStreak} Day Streak</Badge>
            </div>

            <div className="analytics-streak-summary">
              <div className="analytics-streak-box">
                <span className="analytics-streak-num" style={{ color: 'var(--color-warning)' }}>
                  {data.currentStreak}
                </span>
                <span className="analytics-streak-lbl">Current Streak</span>
              </div>
              <div className="analytics-streak-divider" />
              <div className="analytics-streak-box">
                <span className="analytics-streak-num" style={{ color: 'var(--accent)' }}>
                  {data.longestStreak}
                </span>
                <span className="analytics-streak-lbl">Longest Streak</span>
              </div>
            </div>

            <div className="analytics-streak-grid">
              {data.recent28DaysStreak &&
                data.recent28DaysStreak.map((isActive, i) => (
                  <div
                    key={i}
                    className={`analytics-streak-cell ${isActive ? 'analytics-streak-cell--active' : ''}`}
                    title={`Day ${28 - i} ago: ${isActive ? 'Completed learning session' : 'No activity'}`}
                  />
                ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--space-3)' }}>
              <p className="analytics-streak-legend">Last 28 days · Green = completed day</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/calendar')}
                icon="📅"
              >
                Open Full Calendar →
              </Button>
            </div>
          </Card>

          {/* Course Summary Comparison */}
          <Card>
            <div className="section-header" style={{ marginBottom: 'var(--space-4)' }}>
              <h3 className="section-title">📚 Course Overview</h3>
              <span className="section-sub">{data.courses?.length || 0} Total</span>
            </div>

            <div className="analytics-course-list">
              {data.courses && data.courses.length > 0 ? (
                data.courses.map((c) => (
                  <div key={c.id} className="analytics-course-row">
                    <div className="analytics-course-header">
                      <span className="analytics-course-name">{c.name}</span>
                      <span className="analytics-course-pct">{c.progress}%</span>
                    </div>
                    <ProgressBar value={c.progress} height={5} />
                    <div className="analytics-course-sub">
                      <span>{c.completedDays} of {c.totalDays} days</span>
                      <Badge variant={c.status === 'ACTIVE' ? 'today' : c.status === 'COMPLETED' ? 'completed' : 'default'} size="sm">
                        {c.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="analytics-empty-hint">No courses created yet.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
};

export default Analytics;
