import React, { useState, useEffect } from 'react';
import Badge from './Badge';
import ProgressBar from './ProgressBar';
import './DayPlanItem.css';

const STATUS_CONFIG = {
  COMPLETED:   { label: 'Completed',   variant: 'completed', icon: '✅' },
  TODAY:       { label: 'Today',       variant: 'today',     icon: '🔵' },
  UPCOMING:    { label: 'Upcoming',    variant: 'upcoming',  icon: '⏳' },
  MISSED:      { label: 'Missed',      variant: 'missed',    icon: '❌' },
  IN_PROGRESS: { label: 'In Progress', variant: 'today',     icon: '⚡' },
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};

const formatTime = (timeStr) => {
  if (!timeStr) return '';
  try {
    const parts = timeStr.split(':');
    const h = parseInt(parts[0], 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${parts[1]} ${ampm}`;
  } catch { return timeStr; }
};

/**
 * DayPlanItem — renders a single learning day card with tasks,
 * automated past missed indicators, completed late badges, and Day-Wise Short Notes.
 */
const DayPlanItem = ({
  day,
  onEditDay,
  onDeleteDay,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleCompleteTask,
  onRequestMissTask,
  onSaveNotes,
}) => {
  const effectiveStatus = day.computedStatus || day.status || 'UPCOMING';
  const config = STATUS_CONFIG[effectiveStatus] || STATUS_CONFIG.UPCOMING;
  const tasks = day.tasks || [];
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
  const dayProgress = tasks.length > 0
    ? Math.round((completedTasks / tasks.length) * 100)
    : (day.status === 'COMPLETED' ? 100 : 0);

  // Short Notes State
  const [notes, setNotes] = useState(day.shortNotes || '');
  const [showNotes, setShowNotes] = useState(!!day.shortNotes);
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  useEffect(() => {
    setNotes(day.shortNotes || '');
  }, [day.shortNotes]);

  /* ── Day-level action handlers ── */
  const handleEditDay = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onEditDay) onEditDay(day);
  };

  const handleDeleteDay = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onDeleteDay) onDeleteDay(day.id, day.dayNumber);
  };

  const handleAddTask = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onAddTask) onAddTask(day);
  };

  const handleSaveShortNotes = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (!onSaveNotes) return;
    setIsSavingNotes(true);
    try {
      await onSaveNotes(day, notes);
    } finally {
      setIsSavingNotes(false);
    }
  };

  /* ── Task-level action handlers ── */
  const makeEditTask = (task) => (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onEditTask) onEditTask(day, task);
  };

  const makeDeleteTask = (task) => (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onDeleteTask) onDeleteTask(task.id, task.taskName);
  };

  const makeToggleTask = (task) => (e) => {
    e.stopPropagation();
    if (onToggleCompleteTask) onToggleCompleteTask(task);
  };

  const makeMissTask = (task) => (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onRequestMissTask) onRequestMissTask(task);
  };

  return (
    <div id={`day-card-${day.dayNumber}`} className={`dpi-item dpi-item--${effectiveStatus.toLowerCase()}`}>

      {/* ── Left Day Badge ── */}
      <div className="dpi-item__left">
        <div className={`dpi-day-badge dpi-day-badge--${effectiveStatus.toLowerCase()}`}>
          <span className="dpi-day-badge__prefix">DAY</span>
          <span className="dpi-day-badge__num">{day.dayNumber}</span>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="dpi-item__content">

        {/* Day Header Row */}
        <div className="dpi-item__header">
          <div className="dpi-item__meta-top">
            <Badge variant="accent" size="sm">{day.category || 'General'}</Badge>
            <span className="dpi-item__date">
              📅 {formatDate(day.plannedDate)}
              {day.isToday && <span className="dpi-item__today-pill">Today</span>}
            </span>
            {day.completedLate && (
              <Badge variant="warning" size="sm">✓ Completed Late</Badge>
            )}
          </div>

          <div className="dpi-item__header-right">
            <Badge variant={config.variant} dot>
              {config.icon} {config.label}
            </Badge>
            {/* Day Action Buttons */}
            <div className="dpi-item__day-actions" onClick={e => e.stopPropagation()}>
              <button
                type="button"
                className="dpi-btn-action"
                onClick={handleEditDay}
                title="Edit Day Plan"
                aria-label="Edit Day"
              >
                ✏️
              </button>
              <button
                type="button"
                className="dpi-btn-action dpi-btn-action--danger"
                onClick={handleDeleteDay}
                title="Delete Day Plan"
                aria-label="Delete Day"
              >
                🗑️
              </button>
            </div>
          </div>
        </div>

        {/* Topic */}
        <h4 className="dpi-item__topic">{day.topic}</h4>

        {day.description && (
          <p className="dpi-item__desc">{day.description}</p>
        )}

        {/* Task Progress */}
        {tasks.length > 0 && (
          <div className="dpi-progress-section">
            <div className="dpi-progress-header">
              <span className="dpi-progress-text">{completedTasks} of {tasks.length} tasks completed</span>
              <span className="dpi-progress-pct">{dayProgress}%</span>
            </div>
            <ProgressBar value={dayProgress} height={5} animated />
          </div>
        )}

        {/* Task List */}
        <div className="dpi-tasks-container">
          <div className="dpi-tasks-header">
            <span className="dpi-tasks-title">📋 Tasks ({completedTasks}/{tasks.length})</span>
            <button
              type="button"
              className="dpi-add-task-btn"
              onClick={handleAddTask}
            >
              ＋ Add Task
            </button>
          </div>

          <div className="dpi-tasks-list">
            {tasks.map((task) => {
              const isDone   = task.status === 'COMPLETED';
              const isMissed = task.status === 'MISSED';
              const todayStr = new Date().toISOString().slice(0, 10);
              const isFuture = day.plannedDate && day.plannedDate > todayStr && !isDone;

              return (
                <div
                  key={task.id}
                  className={`dpi-task-row${isDone ? ' dpi-task-row--completed' : ''}${isMissed ? ' dpi-task-row--missed' : ''}${isFuture ? ' dpi-task-row--future' : ''}`}
                >
                  {/* Checkbox */}
                  <label
                    className={`dpi-task-checkbox-label ${isFuture ? 'dpi-task-checkbox-label--disabled' : ''}`}
                    onClick={e => e.stopPropagation()}
                    title={isFuture ? `Scheduled for ${formatDate(day.plannedDate)} (cannot complete before scheduled date)` : (isDone ? 'Mark Pending' : 'Mark Completed')}
                  >
                    <input
                      type="checkbox"
                      checked={isDone}
                      disabled={isFuture}
                      onChange={makeToggleTask(task)}
                      className="dpi-task-checkbox"
                    />
                    <span className="dpi-task-checkbox-custom" style={isFuture ? { opacity: 0.45, cursor: 'not-allowed' } : {}} />
                  </label>

                  {/* Task body */}
                  <div className="dpi-task-body">
                    <div className="dpi-task-name-row" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className={`dpi-task-name${isDone ? ' dpi-task-name--done' : ''}`}>
                        {task.taskName}
                      </span>
                      {isFuture && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'rgba(99, 102, 241, 0.08)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                          ⏳ Available {formatDate(day.plannedDate)}
                        </span>
                      )}
                      {task.completedLate && (
                        <Badge variant="warning" size="sm">✓ Completed Late</Badge>
                      )}
                    </div>
                    {task.description && (
                      <span className="dpi-task-desc">{task.description}</span>
                    )}
                    {isDone && task.completedTime && (
                      <span className="dpi-task-completed-time">
                        ✓ Completed at {formatTime(task.completedTime)}
                      </span>
                    )}
                    {isMissed && task.latestAccountability && (
                      <div className="dpi-task-accountability-pill" title={task.latestAccountability.additionalNote || ''}>
                        <span className="dpi-task-acc-icon">⚠️</span>
                        <span className="dpi-task-acc-reason">Missed: {task.latestAccountability.reason}</span>
                        {task.latestAccountability.additionalNote && (
                          <span className="dpi-task-acc-note">("{task.latestAccountability.additionalNote}")</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Task Action Buttons */}
                  <div className="dpi-task-actions" onClick={e => e.stopPropagation()}>
                    {!isDone && !isMissed && !isFuture && (
                      <button type="button" className="dpi-task-btn-action dpi-task-btn-action--miss"
                        onClick={makeMissTask(task)} title="Mark Task Incomplete">
                        ⚠️ Miss
                      </button>
                    )}
                    {isMissed && (
                      <>
                        <button type="button" className="dpi-task-btn-action dpi-task-btn-action--miss"
                          onClick={makeMissTask(task)} title="Change Incomplete Reason">
                          ⚠️ Reason
                        </button>
                        <button type="button" className="dpi-task-btn-action"
                          onClick={makeToggleTask(task)} title="Retry / Complete Task">
                          ✓ Complete
                        </button>
                      </>
                    )}
                    <button type="button" className="dpi-task-btn-action"
                      onClick={makeEditTask(task)} title="Edit Task">
                      ✏️
                    </button>
                    <button type="button" className="dpi-task-btn-action dpi-task-btn-action--danger"
                      onClick={makeDeleteTask(task)} title="Delete Task">
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}

            {tasks.length === 0 && (
              <div className="dpi-no-tasks">
                <span>No tasks added yet.</span>
                <button type="button" className="dpi-link-btn" onClick={handleAddTask}>
                  Create first task
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Day-Wise Short Notes Section ── */}
        <div className="dpi-notes-section" onClick={e => e.stopPropagation()}>
          <div className="dpi-notes-header">
            <button
              type="button"
              className="dpi-notes-toggle-btn"
              onClick={() => setShowNotes(!showNotes)}
            >
              📝 {showNotes ? 'Hide Day Notes' : notes ? '📝 View Day Notes' : '＋ Add Day Short Notes'}
            </button>
          </div>

          {showNotes && (
            <div className="dpi-notes-box">
              <textarea
                className="dpi-notes-textarea"
                rows={2}
                placeholder={`Write quick summary, key concepts, or formulas learned for Day ${day.dayNumber}...`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="dpi-notes-actions">
                <button
                  type="button"
                  className="dpi-notes-save-btn"
                  onClick={handleSaveShortNotes}
                  disabled={isSavingNotes}
                >
                  {isSavingNotes ? 'Saving...' : '💾 Save Day Notes'}
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default DayPlanItem;
