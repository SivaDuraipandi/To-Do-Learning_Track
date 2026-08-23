import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import './TaskModal.css';

const TaskModal = ({
  isOpen,
  onClose,
  day,
  initialTask = null,
  onSubmit,
  isLoading = false,
}) => {
  const [taskName, setTaskName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialTask) {
        setTaskName(initialTask.taskName || '');
        setDescription(initialTask.description || '');
      } else {
        setTaskName('');
        setDescription('');
      }
      setError('');
    }
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!taskName.trim()) {
      setError('Task name is required.');
      return;
    }
    onSubmit({
      taskName: taskName.trim(),
      description: description.trim() || null,
    });
  };

  const isEdit = !!initialTask;
  const dayNum = day?.dayNumber || initialTask?.dayNumber || '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Task ${dayNum ? `— Day ${dayNum}` : ''}` : `＋ Add Task ${dayNum ? `to Day ${dayNum}` : ''}`}
      size="md"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="task-modal-form" variant="primary" disabled={isLoading}>
            {isLoading ? 'Saving...' : isEdit ? 'Save Task Changes' : 'Add Task'}
          </Button>
        </>
      }
    >
      <form id="task-modal-form" className="task-modal-form" onSubmit={handleSubmit}>
        <div className="df-field">
          <label className="df-label" htmlFor="tm-name">
            Task Name <span className="df-required">*</span>
          </label>
          <input
            id="tm-name"
            type="text"
            className="df-input"
            placeholder="e.g. Learn function syntax, Solve 5 practice questions"
            value={taskName}
            onChange={(e) => {
              setTaskName(e.target.value);
              if (error) setError('');
            }}
            autoFocus
          />
          {error && <p className="df-error">{error}</p>}
        </div>

        <div className="df-field">
          <label className="df-label" htmlFor="tm-desc">
            Description / Checklist notes <span className="df-hint-inline">(optional)</span>
          </label>
          <textarea
            id="tm-desc"
            className="df-input df-textarea"
            rows={3}
            placeholder="Key concepts to cover, links, problem IDs..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
};

export default TaskModal;
