import React, { useState, useEffect } from 'react';
import './CourseForm.css';

const DURATION_PRESETS = [
  { label: '30 Days',  value: 30 },
  { label: '60 Days',  value: 60 },
  { label: '90 Days',  value: 90 },
  { label: '120 Days', value: 120 },
  { label: 'Custom',   value: 'custom' },
];

const EMPTY_FORM = {
  name:        '',
  description: '',
  youtubeUrl:  '',
  chatgptUrl:  '',
  resourceUrl: '',
  duration:    30,
  startDate:   new Date().toISOString().split('T')[0],
  endDate:     '',
  status:      'ACTIVE',
};

const CourseForm = ({
  initialData = null,
  onSubmit,
  onCancel,
  isLoading = false,
  serverErrors = null,
  formId = 'course-form',
}) => {
  const [form, setForm]                       = useState(EMPTY_FORM);
  const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [errors, setErrors]                   = useState({});

  useEffect(() => {
    if (initialData) {
      const isPreset = [30, 60, 90, 120].includes(initialData.duration);
      setIsCustomDuration(!isPreset);
      setForm({
        name:        initialData.name        || '',
        description: initialData.description || '',
        youtubeUrl:  initialData.youtubeUrl  || '',
        chatgptUrl:  initialData.chatgptUrl  || '',
        resourceUrl: initialData.resourceUrl  || '',
        duration:    initialData.duration    || 30,
        startDate:   initialData.startDate   || '',
        endDate:     initialData.endDate     || '',
        status:      initialData.status      || 'ACTIVE',
      });
    } else {
      setForm(EMPTY_FORM);
      setIsCustomDuration(false);
    }
    setErrors({});
  }, [initialData]);

  // Merge server-side field errors into local error state
  useEffect(() => {
    if (serverErrors) {
      setErrors(prev => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  // Auto-calculate end date when start date or duration changes
  useEffect(() => {
    if (form.startDate && form.duration && !isCustomDuration) {
      const start = new Date(form.startDate);
      start.setDate(start.getDate() + Number(form.duration) - 1);
      const yyyy = start.getFullYear();
      const mm   = String(start.getMonth() + 1).padStart(2, '0');
      const dd   = String(start.getDate()).padStart(2, '0');
      setForm(prev => ({ ...prev, endDate: `${yyyy}-${mm}-${dd}` }));
    }
  }, [form.startDate, form.duration, isCustomDuration]);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleDurationPreset = (presetValue) => {
    if (presetValue === 'custom') {
      setIsCustomDuration(true);
    } else {
      setIsCustomDuration(false);
      handleChange('duration', presetValue);
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = 'Course name is required';
    } else if (form.name.trim().length < 2) {
      errs.name = 'Course name must be at least 2 characters';
    }

    if (!form.duration || Number(form.duration) < 1) {
      errs.duration = 'Duration must be at least 1 day';
    }

    if (!form.startDate) {
      errs.startDate = 'Start date is required';
    }

    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      name:        form.name.trim(),
      description: form.description.trim() || null,
      youtubeUrl:  form.youtubeUrl.trim()  || null,
      chatgptUrl:  form.chatgptUrl.trim()  || null,
      resourceUrl: form.resourceUrl.trim()  || null,
      duration:    Number(form.duration),
      startDate:   form.startDate,
      endDate:     form.endDate || null,
      status:      form.status,
    };

    onSubmit(payload);
  };

  return (
    <form id={formId} className="course-form" onSubmit={handleSubmit} noValidate>

      {/* Course Name */}
      <div className={`cf-field ${errors.name ? 'cf-field--error' : ''}`}>
        <label className="cf-label" htmlFor="cf-name">
          Course Name <span className="cf-required">*</span>
        </label>
        <input
          id="cf-name"
          type="text"
          className="cf-input"
          placeholder="e.g. Python Programming, SQL Mastery"
          value={form.name}
          onChange={e => handleChange('name', e.target.value)}
          maxLength={200}
          autoFocus
        />
        {errors.name && <p className="cf-error">{errors.name}</p>}
      </div>

      {/* Description */}
      <div className="cf-field">
        <label className="cf-label" htmlFor="cf-desc">Description</label>
        <textarea
          id="cf-desc"
          className="cf-input cf-textarea"
          placeholder="Brief overview of what this course covers…"
          value={form.description}
          onChange={e => handleChange('description', e.target.value)}
          maxLength={2000}
          rows={2}
        />
      </div>

      {/* ── Quick Study Resource Links ── */}
      <div className="cf-section-title">🔗 Quick Study Links</div>

      {/* YouTube URL */}
      <div className="cf-field">
        <label className="cf-label" htmlFor="cf-youtube">
          🔴 YouTube Playlist / Video URL <span className="cf-hint-inline">(optional)</span>
        </label>
        <input
          id="cf-youtube"
          type="url"
          className="cf-input"
          placeholder="https://www.youtube.com/playlist?list=..."
          value={form.youtubeUrl}
          onChange={e => handleChange('youtubeUrl', e.target.value)}
        />
      </div>

      {/* ChatGPT URL */}
      <div className="cf-field">
        <label className="cf-label" htmlFor="cf-chatgpt">
          🤖 ChatGPT Study Session URL <span className="cf-hint-inline">(optional)</span>
        </label>
        <input
          id="cf-chatgpt"
          type="url"
          className="cf-input"
          placeholder="https://chatgpt.com/c/..."
          value={form.chatgptUrl}
          onChange={e => handleChange('chatgptUrl', e.target.value)}
        />
      </div>

      {/* Custom Documentation URL */}
      <div className="cf-field">
        <label className="cf-label" htmlFor="cf-resource">
          🌐 Documentation / Reference Link <span className="cf-hint-inline">(optional)</span>
        </label>
        <input
          id="cf-resource"
          type="url"
          className="cf-input"
          placeholder="https://docs.python.org or custom Drive link..."
          value={form.resourceUrl}
          onChange={e => handleChange('resourceUrl', e.target.value)}
        />
      </div>

      {/* Duration */}
      <div className={`cf-field ${errors.duration ? 'cf-field--error' : ''}`}>
        <label className="cf-label">
          Duration <span className="cf-required">*</span>
        </label>
        <div className="cf-duration-pills">
          {DURATION_PRESETS.map(p => (
            <button
              key={p.value}
              type="button"
              className={`cf-pill ${
                p.value === 'custom'
                  ? (isCustomDuration ? 'cf-pill--active' : '')
                  : (!isCustomDuration && form.duration === p.value ? 'cf-pill--active' : '')
              }`}
              onClick={() => handleDurationPreset(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
        {isCustomDuration && (
          <input
            type="number"
            className="cf-input cf-input--short"
            placeholder="Number of days"
            value={form.duration}
            min={1}
            max={1000}
            onChange={e => handleChange('duration', e.target.value)}
          />
        )}
        {errors.duration && <p className="cf-error">{errors.duration}</p>}
      </div>

      {/* Dates row */}
      <div className="cf-row">
        <div className={`cf-field ${errors.startDate ? 'cf-field--error' : ''}`}>
          <label className="cf-label" htmlFor="cf-start">
            Start Date <span className="cf-required">*</span>
          </label>
          <input
            id="cf-start"
            type="date"
            className="cf-input"
            value={form.startDate}
            onChange={e => handleChange('startDate', e.target.value)}
          />
          {errors.startDate && <p className="cf-error">{errors.startDate}</p>}
        </div>

        <div className="cf-field">
          <label className="cf-label" htmlFor="cf-end">
            End Date <span className="cf-hint-inline">(auto-calculated)</span>
          </label>
          <input
            id="cf-end"
            type="date"
            className="cf-input"
            value={form.endDate}
            onChange={e => handleChange('endDate', e.target.value)}
          />
        </div>
      </div>

    </form>
  );
};

export default CourseForm;
