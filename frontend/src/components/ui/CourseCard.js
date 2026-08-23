import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProgressBar from './ProgressBar';
import Badge from './Badge';
import Button from './Button';
import './CourseCard.css';

/**
 * Status → Badge variant mapping
 */
const statusVariantMap = {
  ACTIVE:    'today',
  PAUSED:    'upcoming',
  COMPLETED: 'completed',
  ARCHIVED:  'missed',
};

/**
 * CourseCard — displays a course card with customized theme color.
 */
const CourseCard = ({ course, onEdit, onDelete, onArchive, onUnarchive, onReschedule }) => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const statusVariant = statusVariantMap[course.status] || 'default';
  const themeColor = course.color || '#d47a32';
  const isArchived = course.status === 'ARCHIVED';

  const handleMenuAction = (action) => {
    setMenuOpen(false);
    if (action) action();
  };

  return (
    <div
      className={`course-card fade-in ${isArchived ? 'course-card--archived' : ''}`}
      style={{
        '--card-theme-color': themeColor,
        borderTopColor: themeColor,
        opacity: isArchived ? 0.85 : 1,
      }}
    >
      {/* Top glowing theme color bar */}
      <div
        className="course-card__accent-bar"
        style={{
          background: `linear-gradient(90deg, ${themeColor}, ${themeColor}66, transparent)`,
        }}
      />

      {/* Header row */}
      <div className="course-card__header">
        <div className="course-card__title-row">
          <span
            className="course-card__color-dot"
            style={{
              backgroundColor: themeColor,
              boxShadow: `0 0 10px ${themeColor}80`,
            }}
          />
          <h3 className="course-card__title">{course.name}</h3>
          <Badge variant={statusVariant} dot>
            {course.status.charAt(0) + course.status.slice(1).toLowerCase()}
          </Badge>
        </div>

        {/* Actions menu */}
        <div className="course-card__menu-wrap">
          <button
            className="course-card__menu-btn"
            onClick={() => setMenuOpen(prev => !prev)}
            aria-label="Course actions"
          >
            ⋯
          </button>
          {menuOpen && (
            <>
              <div className="course-card__menu-backdrop" onClick={() => setMenuOpen(false)} />
              <div className="course-card__menu">
                <button
                  className="course-card__menu-item"
                  onClick={() => handleMenuAction(() => onReschedule && onReschedule(course))}
                >
                  🗓️ Reschedule
                </button>
                <button
                  className="course-card__menu-item"
                  onClick={() => handleMenuAction(() => onEdit && onEdit(course))}
                >
                  ✏️ Edit Course
                </button>
                {isArchived ? (
                  <button
                    className="course-card__menu-item"
                    onClick={() => handleMenuAction(() => onUnarchive && onUnarchive(course.id))}
                  >
                    📦 Restore Course
                  </button>
                ) : (
                  <button
                    className="course-card__menu-item"
                    onClick={() => handleMenuAction(() => onArchive && onArchive(course.id))}
                  >
                    📦 Archive
                  </button>
                )}
                <button
                  className="course-card__menu-item course-card__menu-item--danger"
                  onClick={() => handleMenuAction(() => onDelete && onDelete(course.id, course.name))}
                >
                  🗑 Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Description */}
      {course.description ? (
        <p className="course-card__description">{course.description}</p>
      ) : (
        <p className="course-card__description course-card__description--empty">No description added.</p>
      )}

      {/* Progress section */}
      <div className="course-card__progress-wrap">
        <div className="course-card__progress-header">
          <span className="course-card__progress-label">
            {course.completedDays} of {course.duration} days completed
          </span>
          <span className="course-card__progress-pct" style={{ color: themeColor }}>
            {course.progress}%
          </span>
        </div>
        <ProgressBar value={course.progress} animated height={6} color={themeColor} />
      </div>

      {/* Quick Links Row */}
      {(course.youtubeUrl || course.chatgptUrl || course.resourceUrl) && (
        <div className="course-card__links-row" style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
          {course.youtubeUrl && (
            <a href={course.youtubeUrl} target="_blank" rel="noopener noreferrer" title="Open YouTube Playlist" style={{ fontSize: '12px', textDecoration: 'none', background: 'rgba(255,0,0,0.12)', border: '1px solid rgba(255,0,0,0.3)', padding: '2px 8px', borderRadius: '12px', color: '#ff4d4d' }}>
              🔴 YouTube
            </a>
          )}
          {course.chatgptUrl && (
            <a href={course.chatgptUrl} target="_blank" rel="noopener noreferrer" title="Open ChatGPT Session" style={{ fontSize: '12px', textDecoration: 'none', background: 'rgba(16,163,127,0.12)', border: '1px solid rgba(16,163,127,0.3)', padding: '2px 8px', borderRadius: '12px', color: '#10a37f' }}>
              🤖 ChatGPT
            </a>
          )}
          {course.resourceUrl && (
            <a href={course.resourceUrl} target="_blank" rel="noopener noreferrer" title="Open Documentation" style={{ fontSize: '12px', textDecoration: 'none', background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.3)', padding: '2px 8px', borderRadius: '12px', color: '#38bdf8' }}>
              🌐 Docs
            </a>
          )}
        </div>
      )}

      {/* Footer Action */}
      <Button
        variant="secondary"
        size="sm"
        fullWidth
        onClick={() => navigate(`/courses/${course.id}`)}
      >
        Open Course Plan →
      </Button>
    </div>
  );
};

export default CourseCard;
