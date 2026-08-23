import React, { useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import './GeneratePlanModal.css';

const GeneratePlanModal = ({
  isOpen,
  onClose,
  course,
  onGenerate,
  onOpenImport,
  isLoading = false,
  existingDaysCount = 0,
}) => {
  const [totalDays, setTotalDays] = useState(course?.duration || 30);
  const [startDate, setStartDate] = useState(course?.startDate || '');
  const [defaultTime, setDefaultTime] = useState(60);
  const [category, setCategory] = useState('Coding');
  const [topicPrefix, setTopicPrefix] = useState('');
  const [overwrite, setOverwrite] = useState(true);

  if (!course) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onGenerate({
      totalDays: Number(totalDays),
      startDate: startDate || course.startDate,
      defaultEstimatedTime: Number(defaultTime),
      defaultCategory: category.trim() || 'General',
      topicPrefix: topicPrefix.trim() || null,
      overwriteExisting: overwrite,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`⚡ Generate Learning Plan — ${course.name}`}
      size="md"
      footer={
        <>
          {onOpenImport && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => { onClose(); onOpenImport(); }}
              icon="️"
              style={{ marginRight: 'auto' }}
            >
              Import CSV Instead
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="gen-modal-form" variant="primary" disabled={isLoading}>
            {isLoading ? 'Generating Plan...' : `Generate ${totalDays} Days`}
          </Button>
        </>
      }
    >
      <form id="gen-modal-form" className="gen-modal" onSubmit={handleSubmit}>
        <div className="gen-modal__info-box">
          <div className="gen-modal__info-icon">💡</div>
          <div className="gen-modal__info-text">
            Automatically generates a complete day-by-day structure (Day 1 to Day {totalDays || course.duration}) with calculated planned dates. You can customize individual days anytime after generating.
          </div>
        </div>

        {existingDaysCount > 0 && (
          <div className="gen-modal__warning-box">
            ⚠️ This course currently has <strong>{existingDaysCount} learning days</strong>.
          </div>
        )}

        <div className="gen-modal__grid">
          <div className="df-field">
            <label className="df-label">Total Days to Generate</label>
            <input
              type="number"
              min="1"
              max="365"
              className="df-input"
              value={totalDays}
              onChange={(e) => setTotalDays(e.target.value)}
            />
          </div>

          <div className="df-field">
            <label className="df-label">Plan Start Date</label>
            <input
              type="date"
              className="df-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
        </div>

        <div className="gen-modal__grid">
          <div className="df-field">
            <label className="df-label">Default Study Time (min)</label>
            <input
              type="number"
              min="15"
              max="360"
              step="15"
              className="df-input"
              value={defaultTime}
              onChange={(e) => setDefaultTime(e.target.value)}
            />
          </div>

          <div className="df-field">
            <label className="df-label">Primary Category</label>
            <input
              type="text"
              className="df-input"
              placeholder="e.g. Coding, Aptitude, SQL"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
        </div>

        <div className="df-field">
          <label className="df-label">
            Topic Title Pattern <span className="df-hint-inline">(optional prefix)</span>
          </label>
          <input
            type="text"
            className="df-input"
            placeholder={`e.g. "${course.name} Module" (results in "${course.name} Module 1", Module 2...)`}
            value={topicPrefix}
            onChange={(e) => setTopicPrefix(e.target.value)}
          />
        </div>

        <div className="gen-modal__checkbox-row">
          <label className="gen-modal__checkbox-label">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(e) => setOverwrite(e.target.checked)}
            />
            Replace existing days in this course
          </label>
        </div>

      </form>
    </Modal>
  );
};

export default GeneratePlanModal;
