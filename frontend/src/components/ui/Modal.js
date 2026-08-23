import React, { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import './Modal.css';

/**
 * Modal — accessible reusable dialog rendered via React Portal
 * Portal ensures the modal is always attached to document.body
 * and is NEVER affected by parent scroll, overflow, or transform.
 *
 * Props:
 *   isOpen     {boolean}
 *   onClose    {function}
 *   title      {string}
 *   children   {ReactNode}  — scrollable body content
 *   footer     {ReactNode}  — action buttons (fixed, always visible)
 *   size       {'sm'|'md'|'lg'} — default 'md'
 *   hideClose  {boolean}
 */
const Modal = ({ isOpen, onClose, title, children, footer, size = 'md', hideClose = false }) => {
  const overlayRef = useRef(null);
  const bodyRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Lock body scroll when open; reset inner body scroll to top
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose();
  };

  // Render into document.body via portal
  // This bypasses ALL parent overflow/transform/z-index stacking contexts
  return ReactDOM.createPortal(
    <div
      className="modal-overlay"
      ref={overlayRef}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className={`modal-box modal-box--${size}`}>

        {/* ── Zone 1: Fixed Header ── */}
        <div className="modal-header">
          <h3 className="modal-title" id="modal-title">{title}</h3>
          {!hideClose && (
            <button
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Close modal"
              type="button"
            >
              ✕
            </button>
          )}
        </div>

        {/* ── Zone 2: Scrollable Body ── */}
        <div className="modal-body" ref={bodyRef}>
          {children}
        </div>

        {/* ── Zone 3: Fixed Footer (action buttons) ── */}
        {footer && (
          <div className="modal-footer">
            {footer}
          </div>
        )}

      </div>
    </div>,
    document.body   // portal target — completely outside page scroll
  );
};

export default Modal;
