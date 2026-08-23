import React from 'react';
import './Badge.css';

/**
 * Badge — small status/category pill
 *
 * Props:
 *   children  {ReactNode}
 *   variant   {'completed'|'today'|'upcoming'|'missed'|'default'|'accent'}
 *   size      {'sm'|'md'}
 *   dot       {boolean} show status dot
 */
const Badge = ({ children, variant = 'default', size = 'md', dot = false }) => {
  return (
    <span className={`badge badge--${variant} badge--${size}`}>
      {dot && <span className="badge__dot" />}
      {children}
    </span>
  );
};

export default Badge;
