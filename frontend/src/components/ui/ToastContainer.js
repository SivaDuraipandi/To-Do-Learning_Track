import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate } from 'react-router-dom';
import './ToastContainer.css';

const ICON_MAP = {
  success: '✅',
  warning: '⚠️',
  error:   '❌',
  info:    'ℹ️',
};

const ToastItem = ({ toast, onDismiss }) => {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, toast.duration || 4500);

    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const icon = ICON_MAP[toast.type] || '🔔';

  const handleActionClick = () => {
    if (toast.actionLink) {
      navigate(toast.actionLink);
    }
    onDismiss(toast.id);
  };

  return (
    <div className={`toast-popup toast-popup--${toast.type} ${expanded ? 'toast-popup--expanded' : ''}`} role="alert">
      <div className="toast-popup__ping" />

      {/* Main Top Header Line */}
      <div className="toast-popup__header-line">
        <div className="toast-popup__icon">{icon}</div>

        <div className="toast-popup__summary">
          <span className="toast-popup__title">{toast.title}</span>
          <span className="toast-popup__preview-msg">{toast.msg}</span>
        </div>

        {/* Toggle Details Button */}
        <button
          type="button"
          className="toast-popup__toggle-btn"
          onClick={() => setExpanded(!expanded)}
          title="Toggle details"
        >
          {expanded ? '▲ Hide' : '▼ Details'}
        </button>

        {/* Action button if provided */}
        {toast.actionText && (
          <button
            type="button"
            className="toast-popup__action-btn"
            onClick={handleActionClick}
          >
            {toast.actionText}
          </button>
        )}

        {/* Close Button */}
        <button
          type="button"
          className="toast-popup__close-btn"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
        >
          ✕
        </button>
      </div>

      {/* Expanded Details Body */}
      {expanded && (
        <div className="toast-popup__details-body">
          <p className="toast-popup__full-msg">{toast.msg}</p>
          <div className="toast-popup__details-footer">
            <span className="toast-popup__time">Just now</span>
            {toast.actionLink && (
              <button
                type="button"
                className="toast-popup__inline-link"
                onClick={handleActionClick}
              >
                Go to view →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Auto-dismiss shrinking progress bar */}
      <div
        className="toast-popup__progress-bar"
        style={{ animationDuration: `${toast.duration || 4500}ms` }}
      />
    </div>
  );
};

const ToastContainer = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;

  return ReactDOM.createPortal(
    <div className="toast-portal-container">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>,
    document.body
  );
};

export default ToastContainer;
