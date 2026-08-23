import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import StatCard from '../components/ui/StatCard';
import ProgressBar from '../components/ui/ProgressBar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import DayForm from '../components/ui/DayForm';
import TaskModal from '../components/ui/TaskModal';
import MissedReasonModal from '../components/ui/MissedReasonModal';
import GeneratePlanModal from '../components/ui/GeneratePlanModal';
import ImportPlanModal from '../components/ui/ImportPlanModal';
import DayPlanItem from '../components/ui/DayPlanItem';
import { useToast } from '../context/ToastContext';
import {
  getCourseProgressDetail,
  updateCourse,
  rescheduleCourse,
  archiveCourse,
  unarchiveCourse,
  createCourseDay,
  updateCourseDay,
  deleteCourseDay,
  generateCourseDayPlan,
  importCourseDayPlan,
  createTask,
  updateTask,
  deleteTask,
  completeTask,
  resetTask,
  markTaskMissed,
} from '../services/api';
import './CourseDetail.css';

const TABS = ['Overview', 'Day Plan', 'Activity', 'Analytics'];
const STATUS_FILTERS = ['All', 'COMPLETED', 'TODAY', 'UPCOMING', 'MISSED'];
const CATEGORY_COLORS = ['#6366f1', '#22c55e', '#38bdf8', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];

const statusVariantMap = {
  ACTIVE: 'today',
  PAUSED: 'upcoming',
  COMPLETED: 'completed',
  ARCHIVED: 'missed',
};

const CourseDetail = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();

  // Progress detail data state
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('Day Plan');

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [activityFilter, setActivityFilter] = useState('All');

  // Day Modals
  const [dayModalOpen, setDayModalOpen] = useState(false);
  const [editingDay, setEditingDay] = useState(null);
  const [dayFormLoading, setDayFormLoading] = useState(false);
  const [dayFormErrors, setDayFormErrors] = useState(null);

  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importLoading, setImportLoading] = useState(false);

  // Task Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [activeDayForTask, setActiveDayForTask] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [taskLoading, setTaskLoading] = useState(false);

  const [missModalOpen, setMissModalOpen] = useState(false);
  const [taskToMiss, setTaskToMiss] = useState(null);
  const [missLoading, setMissLoading] = useState(false);

  // Confirm delete & archive modals
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, dayId: null, dayNumber: null });
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [deleteTaskConfirm, setDeleteTaskConfirm] = useState({ show: false, taskId: null, taskName: '' });
  const [deleteTaskLoading, setDeleteTaskLoading] = useState(false);

  const [archiveConfirm, setArchiveConfirm] = useState({ show: false, action: 'archive' });
  const [archiveLoading, setArchiveLoading] = useState(false);

  // Confirm Task Complete Toggle Modal
  const [confirmTaskToggle, setConfirmTaskToggle] = useState({ show: false, task: null, isCompleting: true });
  const [taskToggleLoading, setTaskToggleLoading] = useState(false);

  // Quick Study Links Modal State
  const [editLinksModalOpen, setEditLinksModalOpen] = useState(false);
  const [linksForm, setLinksForm] = useState({ youtubeUrl: '', chatgptUrl: '', resourceUrl: '' });
  const [linksLoading, setLinksLoading] = useState(false);

  // Reschedule Course Start Date State
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [newStartDate, setNewStartDate] = useState('');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  const openRescheduleModal = () => {
    setNewStartDate(detail?.course?.startDate || new Date().toISOString().slice(0, 10));
    setRescheduleModalOpen(true);
  };

  const handleConfirmReschedule = async (e) => {
    if (e) e.preventDefault();
    if (!newStartDate) return;
    setRescheduleLoading(true);
    try {
      await rescheduleCourse(courseId, newStartDate);
      showNotification(`Course rescheduled to start on ${newStartDate}! 🗓️`);
      setRescheduleModalOpen(false);
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message || 'Failed to reschedule course', 'error');
    } finally {
      setRescheduleLoading(false);
    }
  };

  // ── Fetch Full Progress Detail ───────────────────────────────────────────

  const openEditLinksModal = () => {
    if (detail?.course) {
      setLinksForm({
        youtubeUrl: detail.course.youtubeUrl || '',
        chatgptUrl: detail.course.chatgptUrl || '',
        resourceUrl: detail.course.resourceUrl || '',
      });
    }
    setEditLinksModalOpen(true);
  };

  const handleSaveCourseLinks = async (e) => {
    if (e) e.preventDefault();
    setLinksLoading(true);
    try {
      await updateCourse(courseId, {
        name: course.name,
        description: course.description,
        duration: course.duration,
        startDate: course.startDate,
        endDate: course.endDate,
        status: course.status,
        youtubeUrl: linksForm.youtubeUrl.trim() || null,
        chatgptUrl: linksForm.chatgptUrl.trim() || null,
        resourceUrl: linksForm.resourceUrl.trim() || null,
      });
      showNotification('Quick study links updated successfully! 🔗');
      setEditLinksModalOpen(false);
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message || 'Failed to update links', 'error');
    } finally {
      setLinksLoading(false);
    }
  };

  // Toast notice
  const [notification, setNotification] = useState(null);

  // ── Fetch Full Progress Detail ───────────────────────────────────────────
  const fetchProgressDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCourseProgressDetail(courseId);
      setDetail(data);
    } catch (err) {
      setError(err.message || 'Failed to load course progress details.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchProgressDetail();
  }, [fetchProgressDetail]);

  // Auto-scroll to today's active day card if enabled in settings
  useEffect(() => {
    if (detail?.currentDayNumber && activeTab === 'Day Plan') {
      try {
        const s = localStorage.getItem('app-settings');
        const shouldScroll = s ? JSON.parse(s).autoScrollToday !== false : true;
        if (shouldScroll) {
          setTimeout(() => {
            const el = document.getElementById(`day-card-${detail.currentDayNumber}`);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 350);
        }
      } catch {}
    }
  }, [detail?.currentDayNumber, activeTab]);

  const { showToast } = useToast();

  const showNotification = (msg, type = 'success') => {
    showToast(msg, type);
  };

  // ── Day CRUD Handlers ────────────────────────────────────────────────────
  const openAddDayModal = () => {
    setEditingDay(null);
    setDayFormErrors(null);
    setDayModalOpen(true);
  };

  const openEditDayModal = (day) => {
    setEditingDay(day);
    setDayFormErrors(null);
    setDayModalOpen(true);
  };

  const handleDayFormSubmit = async (payload) => {
    setDayFormLoading(true);
    setDayFormErrors(null);
    try {
      if (editingDay) {
        await updateCourseDay(courseId, editingDay.id, payload);
        showNotification(`Day ${payload.dayNumber} updated successfully!`);
      } else {
        await createCourseDay(courseId, payload);
        showNotification(`Day ${payload.dayNumber} added successfully!`);
      }
      setDayModalOpen(false);
      setEditingDay(null);
      await fetchProgressDetail();
    } catch (err) {
      if (err.fieldErrors) {
        setDayFormErrors(err.fieldErrors);
      } else {
        setDayFormErrors({ _general: err.message });
      }
    } finally {
      setDayFormLoading(false);
    }
  };

  const handleSaveDayNotes = async (day, shortNotes) => {
    try {
      const payload = {
        dayNumber: day.dayNumber,
        plannedDate: day.plannedDate,
        category: day.category,
        topic: day.topic,
        description: day.description,
        shortNotes,
        status: day.status,
      };
      await updateCourseDay(courseId, day.id, payload);
      showNotification(`Saved notes for Day ${day.dayNumber}! 📝`);
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message || 'Failed to save day notes', 'error');
    }
  };

  const handleDeleteDayRequest = (dayId, dayNumber) => {
    setDeleteConfirm({ show: true, dayId, dayNumber });
  };

  const handleConfirmDeleteDay = async () => {
    setDeleteLoading(true);
    try {
      await deleteCourseDay(courseId, deleteConfirm.dayId);
      showNotification(`Day ${deleteConfirm.dayNumber} deleted.`);
      setDeleteConfirm({ show: false, dayId: null, dayNumber: null });
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
      setDeleteConfirm({ show: false, dayId: null, dayNumber: null });
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleGeneratePlan = async (options) => {
    setGenLoading(true);
    try {
      const generated = await generateCourseDayPlan(courseId, options);
      showNotification(`Generated ${generated.length} learning days successfully!`);
      setGenModalOpen(false);
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setGenLoading(false);
    }
  };

  const handleImportPlan = async (file, overwrite) => {
    setImportLoading(true);
    try {
      const result = await importCourseDayPlan(courseId, file, overwrite);
      const count = result?.importedCount ?? result?.days?.length ?? 0;
      showNotification(`Import complete: ${count} learning day${count === 1 ? '' : 's'} imported successfully!`);
      setImportModalOpen(false);
      setActiveTab('Day Plan');
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message || 'Failed to import CSV plan.', 'error');
    } finally {
      setImportLoading(false);
    }
  };

  // ── Task Handlers ────────────────────────────────────────────────────────
  const handleOpenAddTask = (day) => {
    setActiveDayForTask(day);
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const handleOpenEditTask = (day, task) => {
    setActiveDayForTask(day);
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleTaskSubmit = async (payload) => {
    setTaskLoading(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload);
        showNotification('Task updated successfully.');
      } else {
        await createTask(activeDayForTask.id, payload);
        showNotification('Task added successfully.');
      }
      setTaskModalOpen(false);
      setEditingTask(null);
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setTaskLoading(false);
    }
  };

  const handleDeleteTaskRequest = (taskId, taskName) => {
    setDeleteTaskConfirm({ show: true, taskId, taskName });
  };

  const handleConfirmDeleteTask = async () => {
    setDeleteTaskLoading(true);
    try {
      await deleteTask(deleteTaskConfirm.taskId);
      showNotification('Task deleted.');
      setDeleteTaskConfirm({ show: false, taskId: null, taskName: '' });
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
      setDeleteTaskConfirm({ show: false, taskId: null, taskName: '' });
    } finally {
      setDeleteTaskLoading(false);
    }
  };

  const handleToggleCompleteTask = (task) => {
    const isCompleting = task.status !== 'COMPLETED';
    setConfirmTaskToggle({ show: true, task, isCompleting });
  };

  const handleConfirmToggleTask = async () => {
    if (!confirmTaskToggle.task) return;
    setTaskToggleLoading(true);
    try {
      if (confirmTaskToggle.isCompleting) {
        await completeTask(confirmTaskToggle.task.id);
        showNotification('Task completed successfully! Progress updated. 🎉');
      } else {
        await resetTask(confirmTaskToggle.task.id);
        showNotification('Task reset to pending.');
      }
      setConfirmTaskToggle({ show: false, task: null, isCompleting: true });
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setTaskToggleLoading(false);
    }
  };

  const handleRequestMissTask = (task) => {
    setTaskToMiss(task);
    setMissModalOpen(true);
  };

  const handleMissTaskSubmit = async (payload) => {
    setMissLoading(true);
    try {
      await markTaskMissed(taskToMiss.id, payload);
      showNotification('Task marked incomplete. Reason saved.');
      setMissModalOpen(false);
      setTaskToMiss(null);
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setMissLoading(false);
    }
  };

  const handleConfirmArchiveToggle = async () => {
    setArchiveLoading(true);
    try {
      if (archiveConfirm.action === 'unarchive') {
        await unarchiveCourse(courseId);
        showNotification('Course restored to Active status! 🎉');
      } else {
        await archiveCourse(courseId);
        showNotification('Course moved to Archive.');
      }
      setArchiveConfirm({ show: false, action: 'archive' });
      await fetchProgressDetail();
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setArchiveLoading(false);
    }
  };

  // ── Helper Formats ───────────────────────────────────────────────────────
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatDateTime = (timestampStr) => {
    if (!timestampStr) return '';
    const d = new Date(timestampStr);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ── Loading & Error States ───────────────────────────────────────────────
  if (loading) {
    return (
      <PageContainer>
        <button className="cd-back" onClick={() => navigate('/courses')}>
          ← Back to Courses
        </button>
        <div className="cd-loading">
          <div className="skeleton cd-loading__hero" />
          <div className="page-grid-4 cd-loading__stats">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton cd-loading__stat" />
            ))}
          </div>
          <div className="skeleton cd-loading__content" />
        </div>
      </PageContainer>
    );
  }

  if (error || !detail || !detail.course) {
    return (
      <PageContainer>
        <div className="cd-not-found">
          <div className="cd-not-found__icon">🔍</div>
          <h2>Course Not Found</h2>
          <p>{error || `No course found with ID ${courseId}.`}</p>
          <Button variant="primary" onClick={() => navigate('/courses')}>
            ← Back to Courses
          </Button>
        </div>
      </PageContainer>
    );
  }

  const course = detail.course;
  const days = detail.days || [];
  const statusVariant = statusVariantMap[course.status] || 'default';

  // Filters
  const categories = ['All', ...detail.categoryProgress.map((c) => c.category)];

  const filteredDays = days.filter((d) => {
    const effectiveStatus = d.computedStatus || d.status || 'UPCOMING';
    const matchStatus = statusFilter === 'All' || effectiveStatus.toUpperCase() === statusFilter.toUpperCase();
    const matchCategory = categoryFilter === 'All' || d.category === categoryFilter;
    return matchStatus && matchCategory;
  });

  const filteredActivity = (detail.activityFeed || []).filter((item) => {
    if (activityFilter === 'All') return true;
    if (activityFilter === 'COMPLETED') return item.type === 'COMPLETED';
    if (activityFilter === 'MISSED') return item.type === 'MISSED';
    return true;
  });

  const nextSuggestedDayNumber = days.length > 0 ? Math.max(...days.map((d) => d.dayNumber)) + 1 : 1;
  const nextSuggestedDate =
    course && course.startDate
      ? new Date(new Date(course.startDate).getTime() + (nextSuggestedDayNumber - 1) * 86400000)
          .toISOString()
          .split('T')[0]
      : new Date().toISOString().split('T')[0];

  const courseColor = (course && course.color) || '#d47a32';

  return (
    <PageContainer>
      {/* Toast notification banner */}
      {notification && (
        <div className={`cd-notification cd-notification--${notification.type}`}>
          <span>{notification.type === 'error' ? '⚠️' : '✅'}</span>
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Back button */}
      <button className="cd-back" onClick={() => navigate('/courses')}>
        ← Back to Courses
      </button>

      {/* Course Completion Celebration Banner (Phase 5) */}
      {detail.isCourseCompleted && (
        <div className="cd-completed-banner">
          <div className="cd-completed-banner__icon">🎉</div>
          <div>
            <h3 className="cd-completed-banner__title">Course Completed!</h3>
            <p className="cd-completed-banner__sub">
              Congratulations! You have completed all {detail.totalDays} learning days and {detail.totalTasks} tasks in <strong>{course.name}</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Course Archived Banner */}
      {course.status === 'ARCHIVED' && (
        <div className="cd-completed-banner" style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.25)' }}>
          <div className="cd-completed-banner__icon">📦</div>
          <div style={{ flex: 1 }}>
            <h3 className="cd-completed-banner__title" style={{ color: '#ef4444' }}>Course Archived</h3>
            <p className="cd-completed-banner__sub">
              This course is currently stored in your archive. You can restore it to resume tracking.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setArchiveConfirm({ show: true, action: 'unarchive' })}>
            📦 Restore Course
          </Button>
        </div>
      )}

      {/* ── Hero Header ────────────────────────────────────────── */}
      <div
        className="cd-hero"
        style={{
          '--course-theme-color': courseColor,
          borderColor: `${courseColor}33`,
          background: `linear-gradient(135deg, ${courseColor}12 0%, var(--bg-surface) 60%)`,
        }}
      >
        <div className="cd-hero__top-row">
          <div className="cd-hero__left">
            <div
              className="cd-hero__emoji"
              style={{
                borderColor: `${courseColor}44`,
                boxShadow: `0 0 16px ${courseColor}22`,
              }}
            >
              📚
            </div>
            <div>
              <div className="cd-hero__badges">
                <Badge variant={statusVariant} dot>
                  {course.status.charAt(0) + course.status.slice(1).toLowerCase()}
                </Badge>
                <Badge variant="default">{course.duration} Days</Badge>
                {detail.currentDayNumber && (
                  <Badge variant="accent">Current: Day {detail.currentDayNumber}</Badge>
                )}
                {days.length > 0 && (
                  <Badge variant="today">{days.length} Days Configured</Badge>
                )}
              </div>
              <h2 className="cd-hero__title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: courseColor,
                    boxShadow: `0 0 10px ${courseColor}`,
                    display: 'inline-block',
                  }}
                />
                {course.name}
              </h2>
              <p className="cd-hero__desc">
                {course.description || 'No description provided for this course.'}
              </p>
              <div className="cd-hero__date-info" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span>📅 Start: <strong>{formatDate(course.startDate)}</strong></span>
                <span>🏁 End: <strong>{formatDate(course.endDate)}</strong></span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={openRescheduleModal}
                  icon="🗓️"
                  title="Reschedule course start date"
                >
                  Reschedule
                </Button>
                {course.status === 'ARCHIVED' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setArchiveConfirm({ show: true, action: 'unarchive' })}
                    style={{ marginLeft: 'auto' }}
                  >
                    📦 Restore Course
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setArchiveConfirm({ show: true, action: 'archive' })}
                    style={{ marginLeft: 'auto' }}
                  >
                    📦 Archive Course
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Circular Progress */}
          <div className="cd-hero__progress-circle">
            <svg viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="var(--bg-elevated)"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke={courseColor}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 34}`}
                strokeDashoffset={`${2 * Math.PI * 34 * (1 - (detail.overallProgress || 0) / 100)}`}
                transform="rotate(-90 40 40)"
              />
            </svg>
            <div className="cd-hero__progress-text">
              <span className="cd-hero__progress-pct" style={{ color: courseColor }}>{detail.overallProgress}%</span>
              <span className="cd-hero__progress-label">complete</span>
            </div>
          </div>
        </div>

        {/* ── Quick Study Links Bar (Integrated) ── */}
        <div className="cd-study-links-bar">
          <div className="cd-study-links-title">
            <span>🔗 Study Links:</span>
          </div>
          <div className="cd-study-links-buttons">
            {course.youtubeUrl ? (
              <a
                href={course.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cd-quick-link-btn cd-quick-link-btn--youtube"
              >
                🔴 YouTube Playlist
              </a>
            ) : (
              <span className="cd-quick-link-btn cd-quick-link-btn--disabled">
                🔴 No YouTube Link
              </span>
            )}

            {course.chatgptUrl ? (
              <a
                href={course.chatgptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cd-quick-link-btn cd-quick-link-btn--chatgpt"
              >
                🤖 ChatGPT Session
              </a>
            ) : (
              <span className="cd-quick-link-btn cd-quick-link-btn--disabled">
                🤖 No ChatGPT Link
              </span>
            )}

            {course.resourceUrl ? (
              <a
                href={course.resourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cd-quick-link-btn cd-quick-link-btn--resource"
              >
                🌐 Documentation / Docs
              </a>
            ) : null}

            <button
              type="button"
              className="cd-quick-link-btn cd-quick-link-btn--edit"
              onClick={openEditLinksModal}
            >
              ✏️ Edit Links
            </button>
          </div>
        </div>
      </div>

      {/* ── Navigation Tabs ────────────────────────────────────── */}
      <div className="cd-tabs">
        {TABS.map((tab) => (
          <button
            key={tab}
            className={`cd-tab ${activeTab === tab ? 'cd-tab--active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            {tab === 'Day Plan' && days.length > 0 && (
              <span className="cd-tab__badge">{days.length}</span>
            )}
            {tab === 'Activity' && detail.activityFeed.length > 0 && (
              <span className="cd-tab__badge">{detail.activityFeed.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab Content ────────────────────────────────────────── */}
      <div className="cd-tab-content">
        {/* ════════════════════════════════════════════════════════════════════
            1. OVERVIEW TAB (Phase 5 Dynamic Category & Progress Breakdown)
           ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'Overview' && (
          <div className="cd-overview-layout">
            {/* ── Summary Cards (Real Database Counts) ────────────────── */}
            <div className="page-grid-4 cd-stats" style={{ marginBottom: 'var(--space-6)' }}>
              <StatCard
                icon="✅"
                label="Completed"
                value={`${detail.completedDays} / ${detail.totalDays}`}
                sub={`${detail.completedTasks} tasks finished`}
                color="completed"
              />
              <StatCard
                icon="🔵"
                label="Today"
                value={detail.currentDayNumber ? `Day ${detail.currentDayNumber}` : 'None'}
                sub={detail.currentDayNumber ? 'Current active day' : 'No tasks today'}
                color="today"
              />
              <StatCard
                icon="⏳"
                label="Upcoming"
                value={detail.remainingDays}
                sub={`${detail.pendingTasks} pending tasks`}
                color="upcoming"
              />
              <StatCard
                icon="❌"
                label="Missed"
                value={detail.missedDays}
                sub={`${detail.missedTasks} missed tasks`}
                color="missed"
              />
            </div>

            <div className="cd-overview">
              {/* Overall Progress Box */}
              <div className="cd-card">
                <h4 className="cd-card__title">Overall Course Progress</h4>
                <div className="cd-overview__progress-row">
                  <ProgressBar
                    value={detail.overallProgress}
                    animated
                    height={10}
                    showLabel
                  />
                </div>
                <div className="cd-overview__meta">
                  <span>{detail.completedTasks} of {detail.totalTasks} total tasks completed</span>
                  <span>{detail.completedDays} of {detail.totalDays} days finished</span>
                </div>

                <div className="cd-overview__metrics-grid">
                  <div className="cd-metric-box">
                    <span className="cd-metric-box__val">{detail.totalTasks}</span>
                    <span className="cd-metric-box__lbl">Total Tasks</span>
                  </div>
                  <div className="cd-metric-box">
                    <span className="cd-metric-box__val" style={{ color: 'var(--color-completed)' }}>
                      {detail.completedTasks}
                    </span>
                    <span className="cd-metric-box__lbl">Completed</span>
                  </div>
                  <div className="cd-metric-box">
                    <span className="cd-metric-box__val" style={{ color: 'var(--color-upcoming)' }}>
                      {detail.pendingTasks}
                    </span>
                    <span className="cd-metric-box__lbl">Pending</span>
                  </div>
                  <div className="cd-metric-box">
                    <span className="cd-metric-box__val" style={{ color: 'var(--color-missed)' }}>
                      {detail.missedTasks}
                    </span>
                    <span className="cd-metric-box__lbl">Missed</span>
                  </div>
                </div>
              </div>

              {/* Course Schedule Card */}
              <div className="cd-card">
                <h4 className="cd-card__title">Schedule & Time Commitment</h4>
                <p className="cd-card__text">
                  {course.description || 'Comprehensive syllabus designed for daily consistency and retention.'}
                </p>
                <div className="cd-overview__info-grid">
                  <div className="cd-overview__info-item">
                    <span className="cd-overview__info-label">Planned Duration</span>
                    <span className="cd-overview__info-value">{course.duration} Days</span>
                  </div>
                  <div className="cd-overview__info-item">
                    <span className="cd-overview__info-label">Configured Days</span>
                    <span className="cd-overview__info-value">{days.length} Days</span>
                  </div>
                  <div className="cd-overview__info-item">
                    <span className="cd-overview__info-label">Total Planned Time</span>
                    <span className="cd-overview__info-value">
                      {Math.floor(detail.totalMinutesPlanned / 60)}h {detail.totalMinutesPlanned % 60}m
                    </span>
                  </div>
                  <div className="cd-overview__info-item">
                    <span className="cd-overview__info-label">Completed Study Time</span>
                    <span className="cd-overview__info-value" style={{ color: 'var(--color-completed)' }}>
                      {Math.floor(detail.totalMinutesCompleted / 60)}h {detail.totalMinutesCompleted % 60}m
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dynamic Category Progress (Phase 5) */}
            <div className="cd-card cd-category-card">
              <div className="section-header" style={{ marginBottom: 'var(--space-4)' }}>
                <div>
                  <h4 className="cd-card__title" style={{ margin: 0 }}>📊 Progress by Category</h4>
                  <p className="section-sub">Real-time completion percentage calculated from active learning days and tasks</p>
                </div>
              </div>

              {detail.categoryProgress.length > 0 ? (
                <div className="cd-category-list">
                  {detail.categoryProgress.map((cat, idx) => (
                    <div key={cat.category} className="cd-category-item">
                      <div className="cd-category-item__header">
                        <div className="cd-category-item__left">
                          <span className="cd-category-item__name">{cat.category}</span>
                          <span className="cd-category-item__sub">
                            {cat.completedTasks} / {cat.totalTasks} tasks completed · {cat.totalDays} days
                          </span>
                        </div>
                        <span className="cd-category-item__pct">{cat.progressPercentage}%</span>
                      </div>
                      <ProgressBar
                        value={cat.progressPercentage}
                        color={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                        height={7}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="cd-empty-hint">No categorized tasks added yet. Add tasks or generate a day plan to see category insights.</p>
              )}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            2. DAY PLAN TAB
           ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'Day Plan' && (
          <div className="cd-dayplan-section">
            {/* Top Toolbar */}
            <div className="cd-dayplan-toolbar">
              <div className="cd-dayplan-toolbar__filters">
                <div className="courses-filters" style={{ marginBottom: 0 }}>
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f}
                      className={`courses-filter-btn ${statusFilter === f ? 'courses-filter-btn--active' : ''}`}
                      onClick={() => setStatusFilter(f)}
                    >
                      {f === 'All' ? 'All Days' : f.charAt(0) + f.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>

                {categories.length > 2 && (
                  <div className="cd-category-filter">
                    <select
                      className="cf-input cf-select cd-cat-select"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c === 'All' ? 'All Categories' : c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="cd-dayplan-toolbar__actions">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setGenModalOpen(true)}
                  icon="⚡"
                >
                  Auto-Plan
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={openAddDayModal}
                  icon="＋"
                >
                  Add Day
                </Button>
              </div>
            </div>

            {/* Plan Info Banner */}
            {days.length > 0 && (
              <div className="cd-plan-summary-bar">
                <div className="cd-plan-summary-bar__item">
                  <span className="cd-plan-summary-bar__label">Total Planned:</span>
                  <span className="cd-plan-summary-bar__val">{days.length} Days</span>
                </div>
                <div className="cd-plan-summary-bar__divider" />
                <div className="cd-plan-summary-bar__item">
                  <span className="cd-plan-summary-bar__label">Total Study Time:</span>
                  <span className="cd-plan-summary-bar__val">
                    {Math.floor(detail.totalMinutesPlanned / 60)}h {detail.totalMinutesPlanned % 60}m
                  </span>
                </div>
                <div className="cd-plan-summary-bar__divider" />
                <div className="cd-plan-summary-bar__item">
                  <span className="cd-plan-summary-bar__label">Overall Progress:</span>
                  <span className="cd-plan-summary-bar__val" style={{ color: 'var(--accent)' }}>
                    {detail.overallProgress}%
                  </span>
                </div>
              </div>
            )}

            {/* Empty State */}
            {days.length === 0 && (
              <div className="cd-dayplan-empty">
                <div className="cd-dayplan-empty__icon">📅</div>
                <h3>No Day Plan Created Yet</h3>
                <p>
                  Set up your day-wise study syllabus for <strong>{course.name}</strong>. Choose an option to get started:
                </p>
                <div className="cd-dayplan-empty__actions">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setGenModalOpen(true)}
                    icon="⚡"
                  >
                    Auto-Generate {course.duration} Days
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setImportModalOpen(true)}
                    icon="📥"
                  >
                    Import CSV or Excel Plan
                  </Button>
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={openAddDayModal}
                    icon="＋"
                  >
                    Add Day 1 Manually
                  </Button>
                </div>
              </div>
            )}

            {/* Filter Empty State */}
            {days.length > 0 && filteredDays.length === 0 && (
              <div className="cd-dayplan-empty" style={{ padding: 'var(--space-10)' }}>
                <div className="cd-dayplan-empty__icon">🔍</div>
                <h3>No days match current filter</h3>
                <p>Try switching to "All Days" or clearing your category selection.</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('All');
                    setCategoryFilter('All');
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            )}

            {/* Days Grid / List */}
            {filteredDays.length > 0 && (
              <div className="cd-dayplan-grid">
                {filteredDays.map((day) => (
                  <DayPlanItem
                    key={day.id}
                    day={day}
                    onEditDay={openEditDayModal}
                    onDeleteDay={handleDeleteDayRequest}
                    onAddTask={handleOpenAddTask}
                    onEditTask={handleOpenEditTask}
                    onDeleteTask={handleDeleteTaskRequest}
                    onToggleCompleteTask={handleToggleCompleteTask}
                    onRequestMissTask={handleRequestMissTask}
                    onSaveNotes={handleSaveDayNotes}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            3. ACTIVITY TAB (Phase 5 Course-Specific Activity Feed)
           ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'Activity' && (
          <div className="cd-activity-section">
            <div className="cd-activity-toolbar">
              <span className="cd-activity-title">📝 Course Completion Activity Log</span>
              <div className="courses-filters" style={{ marginBottom: 0 }}>
                {['All', 'COMPLETED', 'MISSED'].map((f) => (
                  <button
                    key={f}
                    className={`courses-filter-btn ${activityFilter === f ? 'courses-filter-btn--active' : ''}`}
                    onClick={() => setActivityFilter(f)}
                  >
                    {f === 'All' ? 'All Activity' : f === 'COMPLETED' ? '✓ Completed' : '⚠️ Missed Reasons'}
                  </button>
                ))}
              </div>
            </div>

            {filteredActivity.length > 0 ? (
              <div className="cd-activity-feed">
                {filteredActivity.map((act) => {
                  const isDone = act.type === 'COMPLETED';

                  return (
                    <div key={`${act.type}-${act.id}`} className={`cd-act-item ${isDone ? 'cd-act-item--done' : 'cd-act-item--missed'}`}>
                      <div className="cd-act-item__icon">
                        {isDone ? '✅' : '⚠️'}
                      </div>
                      <div className="cd-act-item__content">
                        <div className="cd-act-item__header">
                          <span className="cd-act-item__task-name">{act.taskName}</span>
                          <span className="cd-act-item__time">{formatDateTime(act.timestamp)}</span>
                        </div>

                        <div className="cd-act-item__meta">
                          <Badge variant="accent" size="sm">Day {act.dayNumber}</Badge>
                          <Badge variant="default" size="sm">{act.category}</Badge>
                          <Badge variant={isDone ? 'completed' : 'missed'} size="sm">
                            {isDone ? 'Completed' : 'Missed'}
                          </Badge>
                        </div>

                        {!isDone && act.reason && (
                          <div className="cd-act-item__reason-box">
                            <strong>Reason:</strong> {act.reason}
                            {act.note && <span className="cd-act-item__note"> — "{act.note}"</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="cd-placeholder">
                <div className="cd-placeholder__icon">📝</div>
                <h3>No Course Activity Logged Yet</h3>
                <p>Complete tasks or log missed reasons to build your accountability history for this course.</p>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            4. ANALYTICS TAB (Phase 5 Course Statistics)
           ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'Analytics' && (
          <div className="cd-analytics-section">
            <div className="page-grid-4" style={{ marginBottom: 'var(--space-6)' }}>
              <StatCard
                icon="⏱"
                label="Study Time Done"
                value={`${Math.floor(detail.totalMinutesCompleted / 60)}h ${detail.totalMinutesCompleted % 60}m`}
                sub={`of ${Math.floor(detail.totalMinutesPlanned / 60)}h planned`}
                color="completed"
              />
              <StatCard
                icon="📊"
                label="Task Completion"
                value={`${detail.overallProgress}%`}
                sub={`${detail.completedTasks} / ${detail.totalTasks} tasks`}
                color="today"
              />
              <StatCard
                icon="📚"
                label="Categories"
                value={detail.categoryProgress.length}
                sub="Subject areas"
                color="upcoming"
              />
              <StatCard
                icon="⚠️"
                label="Missed Rate"
                value={`${detail.totalTasks > 0 ? Math.round((detail.missedTasks / detail.totalTasks) * 100) : 0}%`}
                sub={`${detail.missedTasks} tasks flagged`}
                color="missed"
              />
            </div>

            <div className="cd-overview">
              <div className="cd-card">
                <h4 className="cd-card__title">Time Investment vs Planned</h4>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <ProgressBar
                    value={detail.totalMinutesPlanned > 0 ? Math.round((detail.totalMinutesCompleted / detail.totalMinutesPlanned) * 100) : 0}
                    height={8}
                    animated
                    showLabel
                  />
                </div>
                <div className="cd-overview__meta">
                  <span>Completed: {Math.floor(detail.totalMinutesCompleted / 60)}h {detail.totalMinutesCompleted % 60}m</span>
                  <span>Goal: {Math.floor(detail.totalMinutesPlanned / 60)}h {detail.totalMinutesPlanned % 60}m</span>
                </div>
              </div>

              <div className="cd-card">
                <h4 className="cd-card__title">Workload Distribution</h4>
                <div className="cd-category-list">
                  {detail.categoryProgress.map((cat, idx) => (
                    <div key={cat.category} className="cd-category-item">
                      <div className="cd-category-item__header">
                        <span className="cd-category-item__name">{cat.category}</span>
                        <span className="cd-category-item__sub">{cat.totalMinutes} min planned</span>
                      </div>
                      <ProgressBar
                        value={detail.totalMinutesPlanned > 0 ? Math.round((cat.totalMinutes / detail.totalMinutesPlanned) * 100) : 0}
                        color={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                        height={5}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}

      {/* Add / Edit Day Modal */}
      <Modal
        isOpen={dayModalOpen}
        onClose={() => !dayFormLoading && setDayModalOpen(false)}
        title={editingDay ? `Edit Day ${editingDay.dayNumber}` : `Add Learning Day — ${course.name}`}
        size="md"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setDayModalOpen(false)} disabled={dayFormLoading}>
              Cancel
            </Button>
            <Button type="submit" form="day-form" variant="primary" disabled={dayFormLoading}>
              {dayFormLoading ? 'Saving...' : editingDay ? 'Save Day Changes' : 'Add Learning Day'}
            </Button>
          </>
        }
      >
        {dayFormErrors?._general && (
          <div className="form-server-error">{dayFormErrors._general}</div>
        )}
        <DayForm
          initialData={editingDay}
          suggestedDayNumber={nextSuggestedDayNumber}
          suggestedDate={nextSuggestedDate}
          courseName={course.name}
          onSubmit={handleDayFormSubmit}
          isLoading={dayFormLoading}
          serverErrors={dayFormErrors}
          formId="day-form"
        />
      </Modal>

      {/* Add / Edit Task Modal */}
      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        day={activeDayForTask}
        initialTask={editingTask}
        onSubmit={handleTaskSubmit}
        isLoading={taskLoading}
      />

      {/* Missed Reason Modal */}
      <MissedReasonModal
        isOpen={missModalOpen}
        onClose={() => setMissModalOpen(false)}
        task={taskToMiss}
        onSubmit={handleMissTaskSubmit}
        isLoading={missLoading}
      />

      {/* Generate Plan Modal */}
      <GeneratePlanModal
        isOpen={genModalOpen}
        onClose={() => !genLoading && setGenModalOpen(false)}
        course={course}
        onGenerate={handleGeneratePlan}
        onOpenImport={() => setImportModalOpen(true)}
        isLoading={genLoading}
        existingDaysCount={days.length}
      />

      {/* Import Plan Modal */}
      <ImportPlanModal
        isOpen={importModalOpen}
        onClose={() => !importLoading && setImportModalOpen(false)}
        course={course}
        onImport={handleImportPlan}
        isLoading={importLoading}
      />

      {/* Confirm Delete Day Modal */}
      <Modal
        isOpen={deleteConfirm.show}
        onClose={() => !deleteLoading && setDeleteConfirm({ show: false, dayId: null, dayNumber: null })}
        title={`Delete Day ${deleteConfirm.dayNumber}`}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteConfirm({ show: false, dayId: null, dayNumber: null })} disabled={deleteLoading}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDeleteDay} disabled={deleteLoading}>
              {deleteLoading ? 'Deleting...' : 'Delete Day'}
            </Button>
          </>
        }
      >
        <div className="confirm-dialog">
          <div className="confirm-dialog__icon">🗑️</div>
          <p className="confirm-dialog__message">
            Are you sure you want to delete <strong>Day {deleteConfirm.dayNumber}</strong> and all its tasks?
          </p>
        </div>
      </Modal>

      {/* Confirm Delete Task Modal */}
      <Modal
        isOpen={deleteTaskConfirm.show}
        onClose={() => !deleteTaskLoading && setDeleteTaskConfirm({ show: false, taskId: null, taskName: '' })}
        title="Delete Task"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTaskConfirm({ show: false, taskId: null, taskName: '' })} disabled={deleteTaskLoading}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDeleteTask} disabled={deleteTaskLoading}>
              {deleteTaskLoading ? 'Deleting...' : 'Delete Task'}
            </Button>
          </>
        }
      >
        <div className="confirm-dialog">
          <div className="confirm-dialog__icon">🗑️</div>
          <p className="confirm-dialog__message">
            Delete task <strong>"{deleteTaskConfirm.taskName}"</strong>?
          </p>
        </div>
      </Modal>

      {/* Confirm Archive / Restore Modal */}
      <Modal
        isOpen={archiveConfirm.show}
        onClose={() => !archiveLoading && setArchiveConfirm({ show: false, action: 'archive' })}
        title={archiveConfirm.action === 'unarchive' ? 'Restore Course' : 'Archive Course'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setArchiveConfirm({ show: false, action: 'archive' })} disabled={archiveLoading}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmArchiveToggle} disabled={archiveLoading}>
              {archiveLoading ? 'Please wait…' : archiveConfirm.action === 'unarchive' ? 'Restore Course' : 'Archive Course'}
            </Button>
          </>
        }
      >
        <div className="confirm-dialog">
          <div className="confirm-dialog__icon">📦</div>
          <p className="confirm-dialog__message">
            {archiveConfirm.action === 'unarchive' ? (
              <>Restore <em>"{course.name}"</em>? It will return to your active courses list.</>
            ) : (
              <>Archive <em>"{course.name}"</em>? It will be hidden from your main course list but can be restored from the Archive page at any time.</>
            )}
          </p>
        </div>
      </Modal>

      {/* Edit Quick Study Resource Links Modal */}
      <Modal
        isOpen={editLinksModalOpen}
        onClose={() => setEditLinksModalOpen(false)}
        title="🔗 Edit Course Study Links"
        size="md"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setEditLinksModalOpen(false)} disabled={linksLoading}>
              Cancel
            </Button>
            <Button type="submit" form="edit-links-form" variant="primary" disabled={linksLoading}>
              {linksLoading ? 'Saving...' : 'Save Quick Links'}
            </Button>
          </>
        }
      >
        <form id="edit-links-form" onSubmit={handleSaveCourseLinks}>
          <div className="df-field">
            <label className="df-label" htmlFor="el-youtube">
              🔴 YouTube Playlist / Video URL
            </label>
            <input
              id="el-youtube"
              type="url"
              className="df-input"
              placeholder="https://www.youtube.com/playlist?list=..."
              value={linksForm.youtubeUrl}
              onChange={(e) => setLinksForm((prev) => ({ ...prev, youtubeUrl: e.target.value }))}
            />
          </div>

          <div className="df-field" style={{ marginTop: '12px' }}>
            <label className="df-label" htmlFor="el-chatgpt">
              🤖 ChatGPT Study Session URL
            </label>
            <input
              id="el-chatgpt"
              type="url"
              className="df-input"
              placeholder="https://chatgpt.com/c/..."
              value={linksForm.chatgptUrl}
              onChange={(e) => setLinksForm((prev) => ({ ...prev, chatgptUrl: e.target.value }))}
            />
          </div>

          <div className="df-field" style={{ marginTop: '12px' }}>
            <label className="df-label" htmlFor="el-resource">
              🌐 Documentation / Reference Resource URL
            </label>
            <input
              id="el-resource"
              type="url"
              className="df-input"
              placeholder="https://docs.python.org or custom Drive link..."
              value={linksForm.resourceUrl}
              onChange={(e) => setLinksForm((prev) => ({ ...prev, resourceUrl: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      {/* ── Reschedule Course Start Date Modal ──────────────────── */}
      <Modal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        title="🗓️ Reschedule Course Start Date"
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRescheduleModalOpen(false)}
              disabled={rescheduleLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="reschedule-course-form"
              variant="primary"
              disabled={rescheduleLoading}
              icon="🗓️"
            >
              {rescheduleLoading ? 'Rescheduling...' : 'Confirm Reschedule'}
            </Button>
          </>
        }
      >
        <form id="reschedule-course-form" onSubmit={handleConfirmReschedule} className="course-form">
          <div className="reschedule-info-banner">
            <p>
              Select a new start date for <strong>{course.name}</strong>.
              Day 1 will start on this date, and all {days.length > 0 ? days.length : course.duration} learning days & deadlines will automatically recalibrate.
            </p>
          </div>

          <div className="cf-field">
            <label className="cf-label">Current Schedule</label>
            <div className="reschedule-current-date">
              📅 Start: <strong>{formatDate(course.startDate)}</strong> → 🏁 End: <strong>{formatDate(course.endDate)}</strong>
            </div>
          </div>

          <div className="cf-field">
            <label className="cf-label" htmlFor="reschedule-date">
              New Start Date <span className="cf-required">*</span>
            </label>
            <input
              id="reschedule-date"
              type="date"
              className="cf-input"
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              required
            />
          </div>

          {/* Quick Shortcuts */}
          <div className="reschedule-presets">
            <span className="reschedule-presets-label">Quick Shortcuts:</span>
            <div className="reschedule-presets-btns">
              <button
                type="button"
                className="reschedule-preset-btn"
                onClick={() => setNewStartDate(new Date().toISOString().slice(0, 10))}
              >
                Today
              </button>
              <button
                type="button"
                className="reschedule-preset-btn"
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 1);
                  setNewStartDate(d.toISOString().slice(0, 10));
                }}
              >
                Tomorrow
              </button>
              <button
                type="button"
                className="reschedule-preset-btn"
                onClick={() => {
                  const d = new Date();
                  const dayOfWeek = d.getDay();
                  const daysUntilNextMonday = ((1 + 7 - dayOfWeek) % 7) || 7;
                  d.setDate(d.getDate() + daysUntilNextMonday);
                  setNewStartDate(d.toISOString().slice(0, 10));
                }}
              >
                Next Monday
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* ── Confirm Task Complete Toggle Modal ── */}
      <Modal
        isOpen={confirmTaskToggle.show}
        onClose={() => setConfirmTaskToggle({ show: false, task: null, isCompleting: true })}
        title={confirmTaskToggle.isCompleting ? '✓ Mark Task as Completed?' : '↺ Reset Task to Pending?'}
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setConfirmTaskToggle({ show: false, task: null, isCompleting: true })}
              disabled={taskToggleLoading}
            >
              Cancel
            </Button>
            <Button
              variant={confirmTaskToggle.isCompleting ? 'primary' : 'warning'}
              onClick={handleConfirmToggleTask}
              disabled={taskToggleLoading}
              icon={confirmTaskToggle.isCompleting ? '✓' : '↺'}
            >
              {taskToggleLoading
                ? (confirmTaskToggle.isCompleting ? 'Completing...' : 'Resetting...')
                : (confirmTaskToggle.isCompleting ? 'Yes, Mark Complete' : 'Yes, Reset Task')}
            </Button>
          </>
        }
      >
        <div style={{ textAlign: 'center', padding: '12px 0' }}>
          <span style={{ fontSize: '2.8rem' }}>{confirmTaskToggle.isCompleting ? '🎉' : '📌'}</span>
          <h4 style={{ margin: '8px 0 4px 0', color: 'var(--text-primary)' }}>
            {confirmTaskToggle.isCompleting ? 'Mark this task as completed?' : 'Reset this task to pending?'}
          </h4>
          <p style={{ fontWeight: '700', color: 'var(--accent)', margin: '0 0 6px 0', fontSize: '15px' }}>
            {confirmTaskToggle.task?.taskName}
          </p>
          {confirmTaskToggle.task?.estimatedDurationMinutes && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
              ⏱️ Duration: <strong>{confirmTaskToggle.task.estimatedDurationMinutes} mins</strong>
            </span>
          )}
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
            {confirmTaskToggle.isCompleting
              ? 'Your learning progress and completion statistics will update automatically.'
              : 'This task will be marked as not yet completed.'}
          </p>
        </div>
      </Modal>
    </PageContainer>
  );
};

export default CourseDetail;
