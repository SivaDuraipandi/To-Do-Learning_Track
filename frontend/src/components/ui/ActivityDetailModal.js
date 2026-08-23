import React from 'react';
import Modal from './Modal';
import Badge from './Badge';
import Button from './Button';
import './ActivityDetailModal.css';

const ActivityDetailModal = ({ isOpen, onClose, activity }) => {
  if (!activity) return null;

  const isCompleted = activity.type === 'COMPLETED' || activity.status === 'COMPLETED';

  const formatDateTime = (ts) => {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (dStr) => {
    if (!dStr) return '—';
    return new Date(dStr + 'T00:00:00').toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isCompleted ? '✅ Activity Details — Completed' : '⚠️ Activity Details — Missed'}
      size="md"
    >
      <div className="act-modal">
        {/* Header summary */}
        <div className="act-modal__header">
          <div className="act-modal__title-row">
            <span className="act-modal__task-name">{activity.taskName}</span>
            <Badge variant={isCompleted ? 'completed' : 'missed'} dot>
              {isCompleted ? 'Completed' : 'Missed'}
            </Badge>
          </div>
          <div className="act-modal__tags">
            <Badge variant="accent">{activity.courseName}</Badge>
            <Badge variant="default">Day {activity.dayNumber}</Badge>
            <Badge variant="today">{activity.category || 'General'}</Badge>
          </div>
        </div>

        {/* Task description */}
        {activity.description && (
          <div className="act-modal__section">
            <span className="act-modal__label">Description / Checklist</span>
            <p className="act-modal__desc">{activity.description}</p>
          </div>
        )}

        {/* Time and Dates Grid */}
        <div className="act-modal__grid">
          <div className="act-modal__info-item">
            <span className="act-modal__label">Planned Schedule Date</span>
            <span className="act-modal__val">📅 {formatDate(activity.plannedDate || activity.eventDate)}</span>
          </div>

          <div className="act-modal__info-item">
            <span className="act-modal__label">Estimated Duration</span>
            <span className="act-modal__val">⏱ {activity.estimatedDurationMinutes || 30} min</span>
          </div>

          <div className="act-modal__info-item">
            <span className="act-modal__label">Recorded At</span>
            <span className="act-modal__val">🕒 {formatDateTime(activity.eventTimestamp)}</span>
          </div>

          {isCompleted && activity.completedTime && (
            <div className="act-modal__info-item">
              <span className="act-modal__label">Completion Time</span>
              <span className="act-modal__val" style={{ color: 'var(--color-completed)' }}>
                ✓ {activity.completedTime}
              </span>
            </div>
          )}
        </div>

        {/* Accountability Missed Reason Box */}
        {!isCompleted && activity.missedReason && (
          <div className="act-modal__accountability-box">
            <div className="act-modal__acc-header">
              <span className="act-modal__acc-icon">⚠️</span>
              <span className="act-modal__acc-title">Accountability Reason Logged</span>
            </div>
            <p className="act-modal__acc-reason">
              <strong>Reason:</strong> {activity.missedReason}
            </p>
            {activity.missedNote && (
              <p className="act-modal__acc-note">
                <strong>Additional Reflection:</strong> "{activity.missedNote}"
              </p>
            )}
          </div>
        )}

        <div className="act-modal__actions">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ActivityDetailModal;
