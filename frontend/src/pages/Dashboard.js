import React, { useState, useEffect, useCallback } from 'react';
import PageContainer from '../components/layout/PageContainer';
import StatCard from '../components/ui/StatCard';
import ProgressBar from '../components/ui/ProgressBar';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useNavigate } from 'react-router-dom';
import {
  getDashboardSummary,
  getRecentActivities,
  completeCourseDay,
} from '../services/api';
import './Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [completingDayId, setCompletingDayId] = useState(null);
  const [confirmCompleteDay, setConfirmCompleteDay] = useState({ show: false, day: null });

  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [summaryRes, recentRes] = await Promise.all([
        getDashboardSummary(),
        getRecentActivities(3),
      ]);
      setData(summaryRes);
      setRecentActivities(recentRes || []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleCompleteDay = (day) => {
    setConfirmCompleteDay({ show: true, day });
  };

  const handleConfirmCompleteDay = async (day) => {
    if (!day) return;
    try {
      setCompletingDayId(day.id);
      await completeCourseDay(day.courseId, day.id);
      showToast(`🎉 Day ${day.dayNumber} ("${day.topic}") marked complete!`);
      setConfirmCompleteDay({ show: false, day: null });
      const [updatedSummary, updatedRecent] = await Promise.all([
        getDashboardSummary(),
        getRecentActivities(3),
      ]);
      setData(updatedSummary);
      setRecentActivities(updatedRecent || []);
    } catch (err) {
      showToast(err.message);
    } finally {
      setCompletingDayId(null);
    }
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  if (loading) {
    return (
      <PageContainer>
        <div className="dashboard-loading">
          <div className="skeleton" style={{ height: '80px', borderRadius: 'var(--radius-xl)' }} />
          <div className="page-grid-3" style={{ margin: 'var(--space-6) 0' }}>
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: '90px', borderRadius: 'var(--radius-lg)' }} />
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
          <h3>Dashboard Error</h3>
          <p>{error || 'Failed to load dashboard data.'}</p>
          <Button variant="primary" onClick={fetchSummary}>
            Retry
          </Button>
        </div>
      </PageContainer>
    );
  }

  const todayDaysCount = data.todayDaysCount || 0;
  const todayCompletedDaysCount = data.todayCompletedDaysCount || 0;
  const activeCoursesCount = data.courses?.filter((c) => c.status !== 'ARCHIVED').length || 0;
  const todayLearningDays = data.todayLearningDays || [];

  return (
    <PageContainer>
      {/* Toast Notification */}
      {toast && (
        <div className="cd-notification cd-notification--success" style={{ marginBottom: 'var(--space-4)' }}>
          <span>✅</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Leave / Study Pause Banner */}
      {data.isLeaveDay && (
        <div className="cd-completed-banner" style={{ background: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.3)', marginBottom: 'var(--space-6)' }}>
          <div className="cd-completed-banner__icon">🏖️</div>
          <div style={{ flex: 1 }}>
            <h3 className="cd-completed-banner__title" style={{ color: '#f59e0b' }}>Study Leave in Progress</h3>
            <p className="cd-completed-banner__sub">
              You are currently on a scheduled study pause (Reason: <strong>{data.leaveReason || 'Personal Break'}</strong>).
              Your syllabus has shifted forward and your learning streak is preserved!
            </p>
          </div>
        </div>
      )}

      {/* ── Minimal Hero Greeting ───────────────────────────────── */}
      <div className="dashboard-hero animate-slide-up">
        <div>
          <h2 className="dashboard-hero__title">
            {greeting}, <span className="dashboard-hero__name">{data.userName || 'Learner'}</span> 👋
          </h2>
          <p className="dashboard-hero__sub">
            Focus on completing your daily learning days and build consistency across your courses.
          </p>
        </div>

        <div className="dashboard-hero__badge">
          <div className="dashboard-hero__badge-num">{data.overallDayProgress ?? data.overallProgress ?? 0}%</div>
          <div className="dashboard-hero__badge-text">Days Complete</div>
        </div>
      </div>

      {/* ── 3 High-Impact Key Stats ────────────────────────────── */}
      <div className="dashboard-stats-3 animate-slide-up delay-1">
        <StatCard
          icon={data.isLeaveDay ? '🏖️' : '📌'}
          label="Today's Days"
          value={data.isLeaveDay ? 'Leave Day' : (todayDaysCount > 0 ? `${todayCompletedDaysCount} / ${todayDaysCount}` : '0')}
          sub={data.isLeaveDay ? `Study paused (${data.leaveReason || 'Personal break'})` : (todayDaysCount > 0 ? (todayCompletedDaysCount === todayDaysCount ? 'All days finished today! 🎉' : `${todayDaysCount - todayCompletedDaysCount} learning days remaining`) : 'No days scheduled today')}
          color={data.isLeaveDay ? 'warning' : 'today'}
        />
        <StatCard
          icon="📚"
          label="Active Courses"
          value={activeCoursesCount}
          sub="Courses in progress"
          color="upcoming"
        />
        <StatCard
          icon="🔥"
          label="Learning Streak"
          value={`${data.streak || 0} ${data.streak === 1 ? 'Day' : 'Days'}`}
          sub={data.isLeaveDay ? 'Streak preserved during leave! 🛡️' : (data.streak > 0 ? 'Consistent day completion!' : 'Complete a learning day today')}
          color="completed"
        />
      </div>

      {/* ── Main 2-Column Focus Layout ─────────────────────────── */}
      <div className="dashboard-grid animate-slide-up delay-2">
        {/* Left Column: Today's Learning Days */}
        <div className="dashboard-col-left">
          <Card className="dashboard-tasks-card">
            <div className="section-header">
              <div>
                <h3 className="section-title">
                  {data.isLeaveDay ? '🏖️ Today is a Study Leave Day' : "📌 Today's Learning Days"}
                </h3>
                <p className="section-sub">
                  {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
              {data.isLeaveDay ? (
                <span className="dashboard-badge-pill" style={{ color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.4)', background: 'rgba(245, 158, 11, 0.1)' }}>
                  🏖️ Study Paused
                </span>
              ) : todayDaysCount > 0 ? (
                <span className="dashboard-badge-pill">
                  {todayCompletedDaysCount}/{todayDaysCount} Days Done
                </span>
              ) : null}
            </div>

            <div className="dashboard-tasks-list">
              {todayLearningDays.length > 0 ? (
                todayLearningDays.map((day) => {
                  const isDone = day.status === 'COMPLETED';
                  const isCompleting = completingDayId === day.id;

                  return (
                    <div
                      key={day.id}
                      className={`dash-day-card ${isDone ? 'dash-day-card--completed' : ''}`}
                    >
                      <div className="dash-day-card__header">
                        <div className="dash-day-card__badge-row">
                          <span className="dash-day-card__day-num">DAY {day.dayNumber}</span>
                          <span className="dash-day-card__course">{day.courseName}</span>
                          {day.category && (
                            <Badge size="sm" variant="default">
                              {day.category}
                            </Badge>
                          )}
                        </div>
                        {isDone ? (
                          <Badge variant="completed">✓ Completed</Badge>
                        ) : (
                          <Badge variant="today">Scheduled Today</Badge>
                        )}
                      </div>

                      <h4 className="dash-day-card__title">{day.topic}</h4>

                      {day.description && (
                        <p className="dash-day-card__desc">{day.description}</p>
                      )}

                      <div className="dash-day-card__progress-wrap">
                        <ProgressBar
                          progress={day.progressPercentage || 0}
                          size="sm"
                          showPercent
                        />
                        <span className="dash-day-card__task-count">
                          {day.completedTasks || 0} / {day.totalTasks || 0} tasks finished
                        </span>
                      </div>

                      <div className="dash-day-card__footer">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/courses/${day.courseId}`)}
                        >
                          View Course Details →
                        </Button>
                        {!isDone && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isCompleting}
                            onClick={() => handleCompleteDay(day)}
                          >
                            {isCompleting ? 'Completing...' : '✓ Complete Whole Day'}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : data.isLeaveDay ? (
                <div className="dashboard-empty-state" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, var(--bg-surface) 100%)', borderColor: 'rgba(245, 158, 11, 0.35)' }}>
                  <span className="dashboard-empty-state__icon" style={{ fontSize: '2.8rem' }}>🏖️</span>
                  <h4 style={{ color: '#f59e0b', fontSize: 'var(--font-lg)', fontWeight: '800', margin: '6px 0 4px 0' }}>
                    Today is a Study Leave Day
                  </h4>
                  <p style={{ fontWeight: '600', color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                    Reason: <strong>{data.leaveReason || 'Personal Break'}</strong>
                  </p>
                  <p style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', maxWidth: '340px', margin: '0 auto 14px auto', lineHeight: 1.5 }}>
                    Your study schedule is paused for today. No tasks are scheduled, and your daily streak is completely protected.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate('/calendar')}
                  >
                    View in Calendar 🗓️
                  </Button>
                </div>
              ) : (
                <div className="dashboard-empty-state">
                  <span className="dashboard-empty-state__icon">✨</span>
                  <h4>No learning days scheduled for today</h4>
                  <p>Explore your active courses or auto-generate day plans to stay on track.</p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/courses')}
                  >
                    View Courses →
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Compact Recent Activity */}
          {recentActivities.length > 0 && (
            <Card className="dashboard-recent-card">
              <div className="section-header">
                <h3 className="section-title">⚡ Recent Activity</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/activity')}
                >
                  View All →
                </Button>
              </div>

              <div className="dash-recent-compact">
                {recentActivities.map((act) => (
                  <div
                    key={`${act.type}-${act.id}`}
                    className="dash-recent-compact-row"
                    onClick={() => navigate('/activity')}
                  >
                    <span className="dash-recent-compact-icon">
                      {act.type === 'COMPLETED' ? '✅' : '⚠️'}
                    </span>
                    <div className="dash-recent-compact-body">
                      <span className="dash-recent-compact-task">{act.taskName}</span>
                      <span className="dash-recent-compact-course">({act.courseName})</span>
                    </div>
                    <span className="dash-recent-compact-time">
                      {formatRelativeTime(act.eventTimestamp || act.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Course Progress Overview */}
        <div className="dashboard-col-right">
          <Card>
            <div className="section-header">
              <div>
                <h3 className="section-title">📚 Course Progress</h3>
                <p className="section-sub">Active learning plans</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/courses')}
              >
                All Courses →
              </Button>
            </div>

            <div className="dashboard-courses-list">
              {data.courses && data.courses.length > 0 ? (
                data.courses.map((course) => (
                  <div
                    key={course.id}
                    className="dashboard-course-card"
                    onClick={() => navigate(`/courses/${course.id}`)}
                  >
                    <div className="dashboard-course-card__top">
                      <span className="dashboard-course-card__name">{course.name}</span>
                      <Badge size="sm" variant={course.status === 'COMPLETED' ? 'completed' : 'active'}>
                        {course.category}
                      </Badge>
                    </div>

                    <ProgressBar progress={course.progress || 0} size="sm" />

                    <div className="dashboard-course-card__meta">
                      <span>{course.completedDays || 0} / {course.totalDays || 0} Days</span>
                      <span className="dashboard-course-card__pct">{course.progress || 0}%</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="dashboard-empty-state">
                  <span className="dashboard-empty-state__icon">📚</span>
                  <h4>No active courses</h4>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/courses')}
                  >
                    + Add First Course
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* ── Confirm Complete Day Modal ── */}
      <Modal
        isOpen={confirmCompleteDay.show}
        onClose={() => setConfirmCompleteDay({ show: false, day: null })}
        title="✓ Mark Day as Completed?"
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setConfirmCompleteDay({ show: false, day: null })}
              disabled={completingDayId !== null}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => handleConfirmCompleteDay(confirmCompleteDay.day)}
              disabled={completingDayId !== null}
              icon="✓"
            >
              {completingDayId ? 'Completing...' : 'Yes, Mark Complete'}
            </Button>
          </>
        }
      >
        <div style={{ textAlign: 'center', padding: '12px 0' }}>
          <span style={{ fontSize: '2.8rem' }}>🎉</span>
          <h4 style={{ margin: '8px 0 4px 0', color: 'var(--text-primary)' }}>
            Complete Day {confirmCompleteDay.day?.dayNumber}?
          </h4>
          <p style={{ fontWeight: '700', color: 'var(--accent)', margin: '0 0 6px 0', fontSize: '15px' }}>
            {confirmCompleteDay.day?.topic}
          </p>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
            Course: <strong>{confirmCompleteDay.day?.courseName}</strong>
          </span>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
            Are you sure you want to mark this entire learning day as completed?
          </p>
        </div>
      </Modal>
    </PageContainer>
  );
};

export default Dashboard;
