import React, { useState, useEffect } from 'react';
import './DayForm.css';

const CATEGORY_SUGGESTIONS = [
  'Coding', 'Python', 'SQL', 'Aptitude', 'Reasoning',
  'Data Structures', 'Algorithms', 'Web Dev', 'Communication', 'Revision'
];

const STATUS_OPTIONS = [
  { value: 'UPCOMING',    label: '⏳ Upcoming' },
  { value: 'TODAY',       label: '🔵 Today' },
  { value: 'IN_PROGRESS', label: '⚡ In Progress' },
  { value: 'COMPLETED',   label: '✅ Completed' },
  { value: 'MISSED',      label: '❌ Missed' },
];

const DayForm = ({
  initialData = null,
  suggestedDayNumber = 1,
  suggestedDate = '',
  courseName = '',
  onSubmit,
  isLoading = false,
  serverErrors = null,
  formId = 'day-form',
}) => {
  const [dayNumber, setDayNumber]     = useState(suggestedDayNumber);
  const [plannedDate, setPlannedDate] = useState(suggestedDate);
  const [category, setCategory]       = useState('Coding');
  const [topic, setTopic]             = useState('');
  const [description, setDescription] = useState('');
  const [shortNotes, setShortNotes]   = useState('');
  const [status, setStatus]           = useState('UPCOMING');
  const [errors, setErrors]           = useState({});

  useEffect(() => {
    if (initialData) {
      setDayNumber(initialData.dayNumber || 1);
      setPlannedDate(initialData.plannedDate || '');
      setCategory(initialData.category || 'General');
      setTopic(initialData.topic || '');
      setDescription(initialData.description || '');
      setShortNotes(initialData.shortNotes || '');
      setStatus(initialData.status || 'UPCOMING');
    } else {
      setDayNumber(suggestedDayNumber || 1);
      setPlannedDate(suggestedDate || '');
      setCategory('Coding');
      setTopic('');
      setDescription('');
      setShortNotes('');
      setStatus('UPCOMING');
    }
    setErrors({});
  }, [initialData, suggestedDayNumber, suggestedDate]);

  useEffect(() => {
    if (serverErrors) {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  const validate = () => {
    const errs = {};
    if (!dayNumber || Number(dayNumber) < 1) {
      errs.dayNumber = 'Day number must be 1 or greater';
    }
    if (!plannedDate) {
      errs.plannedDate = 'Planned date is required';
    }
    if (!topic.trim()) {
      errs.topic = 'Topic is required';
    } else if (topic.trim().length < 2) {
      errs.topic = 'Topic must be at least 2 characters';
    }
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      dayNumber: Number(dayNumber),
      plannedDate,
      category: category.trim() || 'General',
      topic: topic.trim(),
      description: description.trim() || null,
      shortNotes: shortNotes.trim() || null,
      estimatedTimeMinutes: initialData?.estimatedTimeMinutes || 60,
      status,
    };

    onSubmit(payload);
  };

  return (
    <form id={formId} className="day-form" onSubmit={handleSubmit} noValidate>
      {/* Day Number & Planned Date */}
      <div className="df-row">
        <div className={`df-field ${errors.dayNumber ? 'df-field--error' : ''}`}>
          <label className="df-label" htmlFor="df-day-number">
            Day Number <span className="df-required">*</span>
          </label>
          <div className="df-input-with-prefix">
            <span className="df-prefix">Day</span>
            <input
              id="df-day-number"
              type="number"
              min="1"
              max="1000"
              className="df-input"
              value={dayNumber}
              onChange={(e) => {
                setDayNumber(e.target.value);
                if (errors.dayNumber) setErrors((prev) => ({ ...prev, dayNumber: undefined }));
              }}
            />
          </div>
          {errors.dayNumber && <p className="df-error">{errors.dayNumber}</p>}
        </div>

        <div className={`df-field ${errors.plannedDate ? 'df-field--error' : ''}`}>
          <label className="df-label" htmlFor="df-planned-date">
            Planned Date <span className="df-required">*</span>
          </label>
          <input
            id="df-planned-date"
            type="date"
            className="df-input"
            value={plannedDate}
            onChange={(e) => {
              setPlannedDate(e.target.value);
              if (errors.plannedDate) setErrors((prev) => ({ ...prev, plannedDate: undefined }));
            }}
          />
          {errors.plannedDate && <p className="df-error">{errors.plannedDate}</p>}
        </div>
      </div>

      {/* Category */}
      <div className="df-field">
        <label className="df-label">Category</label>
        <div className="df-category-chips">
          {CATEGORY_SUGGESTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`df-chip ${category.toLowerCase() === cat.toLowerCase() ? 'df-chip--active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          className="df-input df-input--sm"
          placeholder="Or type a custom category..."
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </div>

      {/* Topic */}
      <div className={`df-field ${errors.topic ? 'df-field--error' : ''}`}>
        <label className="df-label" htmlFor="df-topic">
          Topic / Lesson Title <span className="df-required">*</span>
        </label>
        <input
          id="df-topic"
          type="text"
          className="df-input"
          placeholder="e.g. Functions & Recursion, Time & Work Problems"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            if (errors.topic) setErrors((prev) => ({ ...prev, topic: undefined }));
          }}
        />
        {errors.topic && <p className="df-error">{errors.topic}</p>}
      </div>

      {/* Description */}
      <div className="df-field">
        <label className="df-label" htmlFor="df-desc">
          Description & Key Tasks <span className="df-hint-inline">(optional)</span>
        </label>
        <textarea
          id="df-desc"
          className="df-input df-textarea"
          rows={2}
          placeholder="Subtopics, practice questions, or notes for this day..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {/* Short Notes Space for Day */}
      <div className="df-field">
        <label className="df-label" htmlFor="df-notes">
          📝 Day Short Notes / Summary <span className="df-hint-inline">(saved for this day)</span>
        </label>
        <textarea
          id="df-notes"
          className="df-input df-textarea"
          rows={3}
          placeholder="Write key formulas, important concepts learned, or revision summary..."
          value={shortNotes}
          onChange={(e) => setShortNotes(e.target.value)}
        />
      </div>

      {/* Day Status */}
      <div className="df-field">
        <label className="df-label" htmlFor="df-status">
          Day Status
        </label>
        <select
          id="df-status"
          className="df-input df-select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

    </form>
  );
};

export default DayForm;
