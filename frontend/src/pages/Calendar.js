import React, { useState, useEffect, useCallback } from 'react';
import PageContainer from '../components/layout/PageContainer';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import TaskItem from '../components/ui/TaskItem';
import {
  getCalendarMonth,
  getCalendarDateDetail,
  completeTask,
  resetTask,
  getLeaveRecords,
  updateLeaveRecord,
  deleteLeaveRecord,
} from '../services/api';
import './Calendar.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const Calendar = () => {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1); // 1-indexed

  const [monthData, setMonthData] = useState(null);
  const [monthLoading, setMonthLoading] = useState(true);
  const [monthError, setMonthError] = useState(null);

  // Selected date details
  const [selectedDateStr, setSelectedDateStr] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  );
  const [dateDetail, setDateDetail] = useState(null);
  const [dateLoading, setDateLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Edit Leave Modal State
  const [editLeaveModalOpen, setEditLeaveModalOpen] = useState(false);
  const [editLeaveForm, setEditLeaveForm] = useState({
    id: null,
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [editLeaveLoading, setEditLeaveLoading] = useState(false);

  // All Leaves Overview Modal State
  const [allLeavesModalOpen, setAllLeavesModalOpen] = useState(false);
  const [allLeaves, setAllLeaves] = useState([]);
  const [allLeavesLoading, setAllLeavesLoading] = useState(false);

  // Delete Leave Confirmation
  const [deleteLeaveConfirm, setDeleteLeaveConfirm] = useState({ show: false, id: null });
  const [deleteLeaveLoading, setDeleteLeaveLoading] = useState(false);

  // Confirm Task Complete Toggle Modal
  const [confirmTaskToggle, setConfirmTaskToggle] = useState({ show: false, task: null, isCompleting: true });
  const [taskToggleLoading, setTaskToggleLoading] = useState(false);

  // Format month string e.g. "2026-08"
  const yearMonthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const openEditLeaveFromDetail = () => {
    if (!dateDetail || !dateDetail.leaveRecordId) return;
    setEditLeaveForm({
      id: dateDetail.leaveRecordId,
      startDate: dateDetail.leaveStartDate || selectedDateStr,
      endDate: dateDetail.leaveEndDate || selectedDateStr,
      reason: dateDetail.leaveReason || 'Work commitments',
    });
    setEditLeaveModalOpen(true);
  };

  const openEditLeaveFromList = (leave) => {
    setEditLeaveForm({
      id: leave.id,
      startDate: leave.startDate,
      endDate: leave.endDate,
      reason: leave.reason || 'Work commitments',
    });
    setEditLeaveModalOpen(true);
  };

  const handleSaveEditLeave = async (e) => {
    if (e) e.preventDefault();
    if (!editLeaveForm.id || !editLeaveForm.startDate || !editLeaveForm.endDate) return;
    setEditLeaveLoading(true);
    try {
      await updateLeaveRecord(editLeaveForm.id, {
        startDate: editLeaveForm.startDate,
        endDate: editLeaveForm.endDate,
        reason: editLeaveForm.reason,
      });
      showToast('Leave updated successfully! 🏖️');
      setEditLeaveModalOpen(false);
      if (allLeavesModalOpen) {
        fetchAndOpenAllLeaves();
      }
      await Promise.all([
        fetchMonthCalendar(),
        fetchDateDetail(selectedDateStr),
      ]);
    } catch (err) {
      showToast(err.message || 'Failed to update leave');
    } finally {
      setEditLeaveLoading(false);
    }
  };

  const handleDeleteLeave = async (leaveId) => {
    const idToDelete = leaveId || dateDetail?.leaveRecordId;
    if (!idToDelete) return;
    setDeleteLeaveLoading(true);
    try {
      await deleteLeaveRecord(idToDelete);
      showToast('Leave removed successfully! 🗑️');
      setDeleteLeaveConfirm({ show: false, id: null });
      if (allLeavesModalOpen) {
        fetchAndOpenAllLeaves();
      }
      await Promise.all([
        fetchMonthCalendar(),
        fetchDateDetail(selectedDateStr),
      ]);
    } catch (err) {
      showToast(err.message || 'Failed to delete leave');
    } finally {
      setDeleteLeaveLoading(false);
    }
  };

  const fetchAndOpenAllLeaves = async () => {
    setAllLeavesLoading(true);
    setAllLeavesModalOpen(true);
    try {
      const leaves = await getLeaveRecords();
      setAllLeaves(leaves || []);
    } catch (err) {
      showToast(err.message || 'Failed to load leaves');
    } finally {
      setAllLeavesLoading(false);
    }
  };

  // ── Fetch Month Calendar ──────────────────────────────────────────────────
  const fetchMonthCalendar = useCallback(async () => {
    setMonthLoading(true);
    setMonthError(null);
    try {
      const data = await getCalendarMonth(yearMonthStr);
      setMonthData(data);
    } catch (err) {
      setMonthError(err.message || 'Failed to load calendar data.');
    } finally {
      setMonthLoading(false);
    }
  }, [yearMonthStr]);

  useEffect(() => {
    fetchMonthCalendar();
  }, [fetchMonthCalendar]);

  // ── Fetch Date Detail ─────────────────────────────────────────────────────
  const fetchDateDetail = useCallback(async (dateStr) => {
    if (!dateStr) return;
    setDateLoading(true);
    try {
      const detail = await getCalendarDateDetail(dateStr);
      setDateDetail(detail);
    } catch (err) {
      console.error('Failed to load date details:', err);
    } finally {
      setDateLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDateStr) {
      fetchDateDetail(selectedDateStr);
    }
  }, [selectedDateStr, fetchDateDetail]);

  // ── Month Navigation Handlers ─────────────────────────────────────────────
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleJumpToToday = () => {
    const t = new Date();
    setCurrentYear(t.getFullYear());
    setCurrentMonth(t.getMonth() + 1);
    const todayStr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    setSelectedDateStr(todayStr);
  };

  // ── Task Toggle Handler within Date Detail ────────────────────────────────
  const handleToggleTask = (task) => {
    const isCompleting = task.status !== 'COMPLETED';
    setConfirmTaskToggle({ show: true, task, isCompleting });
  };

  const handleConfirmToggleTask = async () => {
    if (!confirmTaskToggle.task) return;
    setTaskToggleLoading(true);
    try {
      if (confirmTaskToggle.isCompleting) {
        await completeTask(confirmTaskToggle.task.id);
        showToast('Task completed successfully! 🎉');
      } else {
        await resetTask(confirmTaskToggle.task.id);
        showToast('Task reset to pending.');
      }
      setConfirmTaskToggle({ show: false, task: null, isCompleting: true });
      await Promise.all([
        fetchDateDetail(selectedDateStr),
        fetchMonthCalendar(),
      ]);
    } catch (err) {
      showToast(err.message || 'Failed to update task');
    } finally {
      setTaskToggleLoading(false);
    }
  };

  // ── Calendar Grid Generation ──────────────────────────────────────────────
  const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(d);
  }

  const getDateKey = (dayNum) =>
    `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

  return (
    <PageContainer>
      {/* Toast */}
      {toast && (
        <div className="cd-notification cd-notification--success" style={{ marginBottom: 'var(--space-4)' }}>
          <span>✅</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Error */}
      {monthError && (
        <div className="cd-notification cd-notification--error" style={{ marginBottom: 'var(--space-4)' }}>
          <span>⚠️</span>
          <span>{monthError}</span>
        </div>
      )}

      {/* ── Page Header ────────────────────────────────────────── */}
      <div className="cal-header">
        <div>
          <h2 className="cal-header__title">Learning Calendar</h2>
          <p className="cal-header__sub">
            Track day-wise course completions, automated past missed days, and study records
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchAndOpenAllLeaves}
            icon="🏖️"
            title="View, edit, or delete scheduled leave periods"
          >
            Manage Leaves
          </Button>

          {/* Legend */}
          <div className="cal-legend">
            <div className="cal-legend__item">
              <div className="cal-legend__dot cal-legend__dot--completed" />
              <span>Fully Completed</span>
            </div>
            <div className="cal-legend__item">
              <div className="cal-legend__dot cal-legend__dot--today" />
              <span>Today</span>
            </div>
            <div className="cal-legend__item">
              <div className="cal-legend__dot cal-legend__dot--partial" />
              <span>Partially Done</span>
            </div>
            <div className="cal-legend__item">
              <div className="cal-legend__dot cal-legend__dot--upcoming" />
              <span>Upcoming</span>
            </div>
            <div className="cal-legend__item">
              <div className="cal-legend__dot cal-legend__dot--missed" />
              <span>Missed (Red)</span>
            </div>
            <div className="cal-legend__item">
              <div className="cal-legend__dot cal-legend__dot--leave" />
              <span>🏖️ Leave / Pause</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Summary Counts (Day-Wise Counts) ────────────────────── */}
      <div className="cal-summary">
        <div className="cal-summary__pill cal-summary__pill--completed">
          <span className="cal-summary__value">
            {monthData?.totalMonthCompletedDays ?? monthData?.totalCompletedDays ?? 0} / {monthData?.totalMonthScheduledDays ?? monthData?.totalCompletedDays ?? 0}
          </span>
          <span className="cal-summary__label">Completed Course Days</span>
        </div>
        <div className="cal-summary__pill cal-summary__pill--today">
          <span className="cal-summary__value">{monthData?.totalPartialDays || 0}</span>
          <span className="cal-summary__label">Partial Days</span>
        </div>
        <div className="cal-summary__pill cal-summary__pill--upcoming">
          <span className="cal-summary__value">{monthData?.totalUpcomingDays || 0}</span>
          <span className="cal-summary__label">Upcoming Days</span>
        </div>
        <div className="cal-summary__pill cal-summary__pill--missed">
          <span className="cal-summary__value">{monthData?.totalMissedDays || 0}</span>
          <span className="cal-summary__label">Missed Days</span>
        </div>
      </div>

      {/* ── Main Layout: Calendar + Date Details Panel ─────────── */}
      <div className="cal-layout">
        {/* Left: Monthly Calendar Card */}
        <div className="cal-card">
          <div className="cal-nav">
            <div className="cal-nav__left">
              <button
                type="button"
                className="cal-nav__btn"
                onClick={handlePrevMonth}
                title="Previous Month"
              >
                ←
              </button>
              <h3 className="cal-nav__title">
                {MONTH_NAMES[currentMonth - 1]} {currentYear}
              </h3>
              <button
                type="button"
                className="cal-nav__btn"
                onClick={handleNextMonth}
                title="Next Month"
              >
                →
              </button>
            </div>

            <Button variant="secondary" size="sm" onClick={handleJumpToToday}>
              Today
            </Button>
          </div>

          <div className="cal-weekdays">
            {WEEKDAYS.map((w) => (
              <div key={w} className="cal-weekday">
                {w}
              </div>
            ))}
          </div>

          {monthLoading ? (
            <div className="cal-loading-grid">
              {Array.from({ length: 35 }).map((_, idx) => (
                <div key={idx} className="skeleton cal-cell-skeleton" />
              ))}
            </div>
          ) : (
            <div className="cal-grid">
              {calendarCells.map((dayNum, i) => {
                if (!dayNum) {
                  return <div key={`empty-${i}`} className="cal-cell cal-cell--empty" />;
                }

                const dateKey = getDateKey(dayNum);
                const daySummary = monthData?.days?.[dateKey];
                const status = daySummary?.status?.toLowerCase() || 'none';
                const isSelected = selectedDateStr === dateKey;
                const isToday =
                  dayNum === today.getDate() &&
                  currentMonth === today.getMonth() + 1 &&
                  currentYear === today.getFullYear();

                const totalScheduled = daySummary?.totalScheduledDays ?? 0;
                const completedScheduled = daySummary?.completedScheduledDays ?? 0;
                const totalTasks = daySummary?.totalTasks ?? 0;
                const completedTasks = daySummary?.completedTasks ?? 0;

                const isLeave = daySummary?.isLeaveDay || status === 'leave';
                const isFullyDone = totalScheduled > 0 ? completedScheduled === totalScheduled : (totalTasks > 0 && completedTasks === totalTasks);

                return (
                  <div
                    key={dayNum}
                    className={`cal-cell ${isLeave ? 'cal-cell--leave' : `cal-cell--${status}`} ${isSelected ? 'cal-cell--selected' : ''} ${isToday ? 'cal-cell--is-today' : ''}`}
                    onClick={() => setSelectedDateStr(dateKey)}
                  >
                    <span className={`cal-cell__day ${isLeave ? 'cal-cell__day--leave' : ''}`}>{dayNum}</span>

                    {/* Status Dot or Leave Badge */}
                    {isLeave ? (
                      <span className="cal-cell__leave-badge" title={`Leave: ${daySummary?.leaveReason || 'Study Pause'}`}>
                        🏖️
                      </span>
                    ) : status !== 'none' ? (
                      <div className={`cal-cell__dot cal-cell__dot--${status}`} />
                    ) : null}

                    {/* Leave tag indicator */}
                    {isLeave && (
                      <span className="cal-cell__leave-tag">LEAVE</span>
                    )}

                    {/* Day-wise completion count pill (e.g. 0/3, 1/3, 3/3) */}
                    {!isLeave && daySummary && (totalScheduled > 0 || totalTasks > 0) && (
                      <span className={`cal-cell__task-pill ${isFullyDone ? 'cal-cell__task-pill--done' : ''}`}>
                        {totalScheduled > 0
                          ? `${completedScheduled}/${totalScheduled}`
                          : `${completedTasks}/${totalTasks}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Date Details Panel */}
        <div className="cal-detail-card">
          <div className="cal-detail-header">
            <div>
              <span className="cal-detail-sub">SELECTED DATE</span>
              <h3 className="cal-detail-title">
                {dateDetail?.formattedDate || selectedDateStr}
              </h3>
            </div>
            {dateDetail && (
              <Badge variant={dateDetail.isLeaveDay ? 'warning' : dateDetail.status?.toLowerCase() || 'default'} dot>
                {dateDetail.isLeaveDay ? '🏖️ LEAVE' : dateDetail.status}
              </Badge>
            )}
          </div>

          {dateLoading ? (
            <div className="cal-detail-loading">
              <div className="skeleton" style={{ height: '70px', borderRadius: 'var(--radius-md)' }} />
              <div className="skeleton" style={{ height: '180px', borderRadius: 'var(--radius-md)' }} />
            </div>
          ) : dateDetail && dateDetail.courseDays?.length > 0 ? (
            <div className="cal-detail-content">
              {/* Daily Progress Box */}
              <div className="cal-detail-progress-box">
                <div className="cal-detail-prog-header">
                  <span>Course Days Completed</span>
                  <span className="cal-detail-prog-pct">{dateDetail.progressPercentage}%</span>
                </div>
                <ProgressBar value={dateDetail.progressPercentage} height={6} animated />
                <div className="cal-detail-meta-row">
                  <span>
                    {dateDetail.totalScheduledDays > 0
                      ? `${dateDetail.completedScheduledDays} of ${dateDetail.totalScheduledDays} course days done`
                      : `${dateDetail.completedTasks} of ${dateDetail.totalTasks} tasks done`}
                  </span>
                </div>
              </div>

              {/* Course-wise Tasks for this date */}
              <div className="cal-course-days-list">
                {dateDetail.courseDays.map((cd) => (
                  <div key={cd.learningDayId} className="cal-course-day-block">
                    <div className="cal-cd-header">
                      <div className="cal-cd-header-left">
                        <span className="cal-cd-course-name">{cd.courseName}</span>
                        <span className="cal-cd-day-num">Day {cd.dayNumber}</span>
                      </div>
                      <div className="cal-cd-header-badges">
                        {cd.completedLate && (
                          <Badge variant="warning" size="sm">✓ Completed Late</Badge>
                        )}
                        <span className="cal-cd-badge-wrap" title={cd.category}>
                          <Badge variant={cd.dayStatus === 'MISSED' ? 'missed' : cd.completed ? 'completed' : 'accent'} size="sm">
                            {cd.dayStatus === 'MISSED' ? '❌ Missed' : cd.category}
                          </Badge>
                        </span>
                      </div>
                    </div>

                    <h4 className="cal-cd-topic">{cd.topic}</h4>

                    {cd.shortNotes && (
                      <p className="cal-cd-short-notes" style={{ fontSize: '12px', fontStyle: 'italic', color: 'var(--text-secondary)', margin: '4px 0 8px 0', background: 'var(--bg-elevated)', padding: '6px 10px', borderRadius: '4px', borderLeft: '3px solid var(--accent)', wordBreak: 'break-word' }}>
                        📝 <strong>Notes:</strong> {cd.shortNotes}
                      </p>
                    )}

                    {/* Task checklist */}
                    <div className="cal-cd-tasks">
                      {cd.tasks && cd.tasks.map((task) => (
                        <TaskItem
                          key={task.id}
                          task={{ ...task, plannedDate: selectedDateStr }}
                          onToggleComplete={handleToggleTask}
                          compact
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : dateDetail?.isLeaveDay ? (
            <div className="cal-detail-leave">
              <span style={{ fontSize: '3rem' }}>🏖️</span>
              <h4 style={{ color: '#f59e0b', fontSize: 'var(--font-xl)', fontWeight: '800', margin: '8px 0 4px 0' }}>
                {selectedDateStr === new Date().toISOString().slice(0, 10) ? 'Today is a Study Leave Day' : 'Study Leave Day'}
              </h4>
              <div className="cal-leave-reason-box">
                <span className="cal-leave-reason-label">Leave Reason</span>
                <p className="cal-leave-reason-text">
                  {dateDetail.leaveReason || 'Personal Break / Study Pause'}
                </p>
                {dateDetail.leaveStartDate && dateDetail.leaveEndDate && (
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                    📅 Period: {dateDetail.leaveStartDate} to {dateDetail.leaveEndDate}
                  </span>
                )}
              </div>
              <p className="cal-leave-desc">
                Your study schedule is paused for this date. No tasks are scheduled, and your daily streak is completely preserved.
              </p>

              {/* Edit & Delete Action Buttons */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '14px', width: '100%' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={openEditLeaveFromDetail}
                  icon="✏️"
                  style={{ flex: 1 }}
                >
                  Edit Leave
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteLeaveConfirm({ show: true, id: dateDetail.leaveRecordId })}
                  icon="🗑️"
                  style={{ flex: 1 }}
                >
                  Delete Leave
                </Button>
              </div>
            </div>
          ) : (
            <div className="cal-detail-empty">
              <span style={{ fontSize: '2.2rem' }}>📅</span>
              <h4>No Sessions Scheduled</h4>
              <p>No learning plan tasks are assigned for this date.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Edit Leave Modal ── */}
      <Modal
        isOpen={editLeaveModalOpen}
        onClose={() => setEditLeaveModalOpen(false)}
        title="✏️ Edit Study Leave"
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditLeaveModalOpen(false)}
              disabled={editLeaveLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-leave-form"
              variant="primary"
              disabled={editLeaveLoading}
            >
              {editLeaveLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <form id="edit-leave-form" onSubmit={handleSaveEditLeave} className="course-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div className="cf-field">
              <label className="cf-label" htmlFor="edit-leave-start">
                Start Date <span className="cf-required">*</span>
              </label>
              <input
                id="edit-leave-start"
                type="date"
                className="cf-input"
                value={editLeaveForm.startDate}
                onChange={(e) => setEditLeaveForm((prev) => ({ ...prev, startDate: e.target.value }))}
                required
              />
            </div>
            <div className="cf-field">
              <label className="cf-label" htmlFor="edit-leave-end">
                End Date <span className="cf-required">*</span>
              </label>
              <input
                id="edit-leave-end"
                type="date"
                className="cf-input"
                value={editLeaveForm.endDate}
                min={editLeaveForm.startDate}
                onChange={(e) => setEditLeaveForm((prev) => ({ ...prev, endDate: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="cf-field">
            <label className="cf-label" htmlFor="edit-leave-reason">
              Reason for Leave <span className="cf-required">*</span>
            </label>
            <input
              id="edit-leave-reason"
              type="text"
              className="cf-input"
              value={editLeaveForm.reason}
              onChange={(e) => setEditLeaveForm((prev) => ({ ...prev, reason: e.target.value }))}
              placeholder="e.g. Work commitments, Vacation, Sick leave"
              required
            />
          </div>
        </form>
      </Modal>

      {/* ── All Leaves Overview Modal ── */}
      <Modal
        isOpen={allLeavesModalOpen}
        onClose={() => setAllLeavesModalOpen(false)}
        title="🏖️ Scheduled Study Leaves"
        size="lg"
      >
        {allLeavesLoading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading leave records...
          </div>
        ) : allLeaves.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center' }}>
            <span style={{ fontSize: '2.5rem' }}>🏖️</span>
            <h4 style={{ color: 'var(--text-primary)', margin: '8px 0 4px 0' }}>No Active Leave Records</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>You haven't scheduled any study pauses or leave days yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {allLeaves.map((l) => (
              <div
                key={l.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--bg-elevated)',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '15px' }}>🏖️</span>
                    <strong style={{ color: '#f59e0b', fontSize: '14px' }}>
                      {l.startDate} → {l.endDate}
                    </strong>
                    {l.courseName && (
                      <Badge variant="default" size="sm">
                        {l.courseName}
                      </Badge>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <strong>Reason:</strong> {l.reason || 'Personal Break'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditLeaveFromList(l)}
                    icon="✏️"
                  >
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDeleteLeave(l.id)}
                    icon="🗑️"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* ── Confirm Delete Leave Dialog ── */}
      <Modal
        isOpen={deleteLeaveConfirm.show}
        onClose={() => setDeleteLeaveConfirm({ show: false, id: null })}
        title="🗑️ Delete Study Leave"
        size="sm"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setDeleteLeaveConfirm({ show: false, id: null })}
              disabled={deleteLeaveLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => handleDeleteLeave(deleteLeaveConfirm.id)}
              disabled={deleteLeaveLoading}
            >
              {deleteLeaveLoading ? 'Deleting...' : 'Delete Leave'}
            </Button>
          </>
        }
      >
        <div style={{ textAlign: 'center', padding: '12px 0' }}>
          <span style={{ fontSize: '2.5rem' }}>🗑️</span>
          <h4 style={{ margin: '8px 0 4px 0', color: 'var(--text-primary)' }}>Remove this Leave Period?</h4>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>
            This will remove the leave status from the calendar.
          </p>
        </div>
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
            {confirmTaskToggle.task?.taskName || confirmTaskToggle.task?.topic}
          </p>
          {confirmTaskToggle.task?.courseName && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
              Course: <strong>{confirmTaskToggle.task.courseName}</strong>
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

export default Calendar;
