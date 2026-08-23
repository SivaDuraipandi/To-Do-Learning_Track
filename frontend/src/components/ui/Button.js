import React from 'react';
import './Button.css';

/**
 * Button — reusable button with variants
 *
 * Props:
 *   children   {ReactNode}
 *   variant    {'primary'|'secondary'|'ghost'|'danger'}
 *   size       {'sm'|'md'|'lg'}
 *   onClick    {function}
 *   disabled   {boolean}
 *   fullWidth  {boolean}
 *   icon       {ReactNode} optional leading icon
 *   type       {'button'|'submit'|'reset'}
 *   form       {string} optional HTML5 form attribute id
 *   className  {string}
 */
const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  onClick,
  disabled = false,
  fullWidth = false,
  icon,
  type = 'button',
  form,
  className = '',
  ...props
}) => {
  return (
    <button
      type={type}
      form={form}
      onClick={onClick}
      disabled={disabled}
      className={`btn btn--${variant} btn--${size} ${fullWidth ? 'btn--full' : ''} ${className}`}
      {...props}
    >
      {icon && <span className="btn__icon">{icon}</span>}
      {children}
    </button>
  );
};

export default Button;
