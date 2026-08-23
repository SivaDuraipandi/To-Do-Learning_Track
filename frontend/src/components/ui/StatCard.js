import React from 'react';
import './StatCard.css';

/**
 * StatCard — displays a single metric with icon, label, value, sub-text
 *
 * Props:
 *   icon       {string} emoji or element
 *   label      {string}
 *   value      {string|number}
 *   sub        {string} optional subtitle
 *   color      {'completed'|'today'|'upcoming'|'missed'|'accent'} tints the icon
 *   className  {string}
 */
const StatCard = ({ icon, label, value, sub, color = 'accent', className = '' }) => {
  return (
    <div className={`stat-card fade-in ${className}`}>
      <div className={`stat-card__icon stat-card__icon--${color}`}>
        {icon}
      </div>
      <div className="stat-card__body">
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{value}</p>
        {sub && <p className="stat-card__sub">{sub}</p>}
      </div>
    </div>
  );
};

export default StatCard;
