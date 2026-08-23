import React from 'react';
import './ProgressBar.css';

/**
 * ProgressBar — shows a filled track with optional label
 *
 * Props:
 *   value      {number} 0–100
 *   color      {string} CSS color (default: var(--accent))
 *   height     {number} px height (default: 6)
 *   showLabel  {boolean} show % label on right
 *   animated   {boolean} pulse animation on fill
 *   className  {string}
 */
const ProgressBar = ({
  value = 0,
  color,
  height = 6,
  showLabel = false,
  animated = false,
  className = '',
}) => {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className={`progress-bar-wrapper ${className}`}>
      <div className="progress-bar-track" style={{ height }}>
        <div
          className={`progress-bar-fill ${animated ? 'animated' : ''}`}
          style={{
            width: `${clamped}%`,
            background: color || 'var(--accent)',
            height: '100%',
          }}
        />
      </div>
      {showLabel && (
        <span className="progress-bar-label">{clamped}%</span>
      )}
    </div>
  );
};

export default ProgressBar;
