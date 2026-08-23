import React from 'react';
import Badge from './Badge';
import { triggerConfettiBurst } from '../../utils/interactiveEffects';
import './TaskItem.css';

const statusConfig = {
  COMPLETED:   { label: 'Completed',   variant: 'completed', icon: '✓' },
  TODAY:       { label: 'Today',       variant: 'today',     icon: '🔵' },
  UPCOMING:    { label: 'Upcoming',    variant: 'upcoming',  icon: '⏳' },
  PENDING:     { label: 'Pending',     variant: 'today',     icon: '📌' },
  IN_PROGRESS: { label: 'In Progress', variant: 'today',     icon: '⚡' },
  MISSED:      { label: 'Missed',      variant: 'missed',    icon: '❌' },
};

/**
 * TaskItem — displays a single learning task row with checkbox interaction.
 */
const TaskItem = ({ task, onToggleComplete, compact = false }) => {
  const isCompleted = task.status === 'COMPLETED';
  const duration = task.estimatedDurationMinutes || task.duration || 30;
  const courseName = task.courseName || task.course || 'Learning Plan';
  const taskTitle = task.taskName || task.topic || 'Task';
  const dayNum = task.dayNumber || task.day;

  const todayStr = new Date().toISOString().slice(0, 10);
  const plannedDate = task.plannedDate || task.date;
  const isFuture = plannedDate && plannedDate > todayStr && !isCompleted;

  const config = isFuture
    ? { label: 'Upcoming', variant: 'upcoming', icon: '⏳' }
    : (statusConfig[task.status] || statusConfig.PENDING);

  const handleCheckboxChange = (e) => {
    if (isFuture) return;
    if (!isCompleted) {
      triggerConfettiBurst(e.target);
    }
    if (onToggleComplete) {
      onToggleComplete(task);
    }
  };

  const getTooltip = () => {
    if (isFuture) return `Scheduled for ${plannedDate} (cannot complete before scheduled date)`;
    if (isCompleted) return 'Mark Pending';
    return 'Mark Completed';
  };

  return (
    <div className={`task-item task-item--${task.status?.toLowerCase()} ${compact ? 'task-item--compact' : ''} ${isCompleted ? 'task-item--is-completed' : ''} ${isFuture ? 'task-item--future' : ''}`}>
      {/* Interactive Checkbox */}
      {onToggleComplete ? (
        <label className={`task-item__checkbox-label ${isFuture ? 'task-item__checkbox-label--disabled' : ''}`} title={getTooltip()}>
          <input
            type="checkbox"
            checked={isCompleted}
            disabled={isFuture}
            onChange={handleCheckboxChange}
            className="task-item__checkbox"
          />
          <span className="task-item__checkbox-custom" style={isFuture ? { opacity: 0.45, cursor: 'not-allowed' } : {}} />
        </label>
      ) : (
        <div className={`task-item__day-badge task-item__day-badge--${task.status?.toLowerCase()}`}>
          {isCompleted ? '✓' : dayNum ? `D${dayNum}` : '📌'}
        </div>
      )}

      {/* Task Content */}
      <div className="task-item__body">
        <div className="task-item__course">
          {courseName} {dayNum ? `· Day ${dayNum}` : ''}
        </div>
        <div className={`task-item__topic ${isCompleted ? 'task-item__topic--done' : ''}`}>
          {taskTitle}
        </div>
      </div>

      {/* Meta */}
      <div className="task-item__meta">
        {task.completedLate && (
          <Badge variant="warning" size="sm">✓ Completed Late</Badge>
        )}
        <Badge variant={config.variant} dot size="sm">
          {config.label}
        </Badge>
      </div>
    </div>
  );
};

export default TaskItem;
