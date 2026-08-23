import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import './MissedReasonModal.css';

const REASON_OPTIONS = [
  { id: 'time',       icon: '⏰', text: "Didn't have enough time" },
  { id: 'difficult',  icon: '🧠', text: 'Topic was difficult' },
  { id: 'priority',   icon: '📌', text: 'Had another priority' },
  { id: 'forgot',     icon: '💭', text: 'Forgot' },
  { id: 'prereq',     icon: '❓', text: "Didn't understand the previous topic" },
  { id: 'technical',  icon: '🛠️', text: 'Technical/problem issue' },
  { id: 'other',      icon: '📝', text: 'Other' },
];

const MissedReasonModal = ({
  isOpen,
  onClose,
  task,
  onSubmit,
  isLoading = false,
}) => {
  const [selectedReason, setSelectedReason] = useState('');
  const [additionalNote, setAdditionalNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && task) {
      setSelectedReason(task.latestAccountability?.reason || '');
      setAdditionalNote(task.latestAccountability?.additionalNote || '');
      setError('');
    }
  }, [isOpen, task]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedReason.trim()) {
      setError('Please select a reason before continuing.');
      return;
    }

    setError('');
    onSubmit({
      reason: selectedReason.trim(),
      additionalNote: additionalNote.trim() || null,
    });
  };

  const handleClose = () => {
    if (isLoading) return;
    setSelectedReason('');
    setAdditionalNote('');
    setError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="⚠️ Mark Task Incomplete"
      size="md"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="missed-modal-form" variant="danger" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Confirm Incomplete'}
          </Button>
        </>
      }
    >
      <form id="missed-modal-form" className="missed-modal" onSubmit={handleSubmit}>
        {task && (
          <div className="missed-modal__task-summary">
            <span className="missed-modal__task-label">Task:</span>
            <span className="missed-modal__task-name">{task.taskName || task.name || 'Task'}</span>
          </div>
        )}

        <div className="missed-modal__question">
          <span className="missed-modal__question-title">
            Why didn't you complete this task? <span className="df-required">*</span>
          </span>
          <span className="missed-modal__question-sub">
            Accountability helps you identify study roadblocks and improve your consistency.
          </span>
        </div>

        <div className="missed-modal__reasons-grid">
          {REASON_OPTIONS.map((opt) => (
            <label
              key={opt.id}
              className={`missed-reason-card ${selectedReason === opt.text ? 'missed-reason-card--selected' : ''}`}
            >
              <input
                type="radio"
                name="missed-reason"
                value={opt.text}
                checked={selectedReason === opt.text}
                onChange={() => {
                  setSelectedReason(opt.text);
                  setError('');
                }}
                className="missed-reason-card__radio"
              />
              <span className="missed-reason-card__icon">{opt.icon}</span>
              <span className="missed-reason-card__text">{opt.text}</span>
            </label>
          ))}
        </div>

        {error && <div className="missed-modal__error">{error}</div>}

        <div className="df-field" style={{ marginTop: 'var(--space-3)' }}>
          <label className="df-label" htmlFor="missed-note">
            Additional Note <span className="df-hint-inline">(optional)</span>
          </label>
          <textarea
            id="missed-note"
            className="df-input df-textarea"
            rows={2}
            placeholder="Add any extra context or reflections..."
            value={additionalNote}
            onChange={(e) => setAdditionalNote(e.target.value)}
          />
        </div>

      </form>
    </Modal>
  );
};

export default MissedReasonModal;
