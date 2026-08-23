import React from 'react';
import './Card.css';

/**
 * Card — base container card
 *
 * Props:
 *   children  {ReactNode}
 *   className {string}
 *   padding   {'sm'|'md'|'lg'} default 'md'
 *   onClick   {function} — makes card interactive/clickable
 *   accent    {boolean} — left accent border
 *   noBorder  {boolean}
 */
const Card = ({
  children,
  className = '',
  padding = 'md',
  onClick,
  accent = false,
  noBorder = false,
}) => {
  return (
    <div
      className={`card-base card-base--pad-${padding} ${accent ? 'card-base--accent' : ''} ${noBorder ? 'card-base--no-border' : ''} ${onClick ? 'card-base--clickable' : ''} ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      {children}
    </div>
  );
};

export default Card;
