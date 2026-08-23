import React, { useState, useRef } from 'react';
import Modal from './Modal';
import Button from './Button';
import { getSampleCsvUrl } from '../../services/api';
import './ImportPlanModal.css';

const ImportPlanModal = ({
  isOpen,
  onClose,
  course,
  onImport,
  isLoading = false,
}) => {
  const [file, setFile] = useState(null);
  const [overwrite, setOverwrite] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  if (!course) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    setError(null);
    const name = selectedFile.name.toLowerCase();
    if (!name.endsWith('.csv') && !name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.txt')) {
      setError('Please select a valid CSV or Excel file (.csv, .xlsx, .xls).');
      return;
    }
    setFile(selectedFile);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to import.');
      return;
    }
    onImport(file, overwrite);
  };

  const handleClose = () => {
    if (isLoading) return;
    setFile(null);
    setError(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`📥 Import Learning Plan — ${course.name}`}
      size="md"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="import-modal-form" variant="primary" disabled={isLoading || !file}>
            {isLoading ? 'Importing File...' : 'Upload & Import Plan'}
          </Button>
        </>
      }
    >
      <form id="import-modal-form" className="import-modal" onSubmit={handleSubmit}>
        {/* Expected Format guide */}
        <div className="import-modal__format-guide">
          <div className="import-modal__guide-header">
            <span className="import-modal__guide-title">Required File Format:</span>
            <a
              href={getSampleCsvUrl(course.id)}
              download="learning_plan_template.csv"
              className="import-modal__template-link"
            >
              📄 Download Sample CSV Template
            </a>
          </div>
          <p className="import-modal__guide-desc">
            Supports standard 3-column or 5-column formats:
          </p>
          <div className="import-modal__cols-pill">
            <code>Day</code> · <code>Phase / Category</code> · <code>Topic / Concepts</code>
          </div>
          <p className="import-modal__guide-desc" style={{ marginTop: '4px', fontSize: '11px' }}>
            Multi-concept topics separated by <code>+</code> or <code>&</code> are automatically split into day-wise tasks!
          </p>
        </div>

        {/* Drag & Drop Area */}
        <div
          className={`import-dropzone ${dragActive ? 'import-dropzone--active' : ''} ${file ? 'import-dropzone--has-file' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv, .xlsx, .xls, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <div className="import-dropzone__icon">
            {file ? '📄' : '📁'}
          </div>
          {file ? (
            <div className="import-dropzone__file-info">
              <span className="import-dropzone__filename">{file.name}</span>
              <span className="import-dropzone__filesize">
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
              <button
                type="button"
                className="import-dropzone__change-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                }}
              >
                Change file
              </button>
            </div>
          ) : (
            <div className="import-dropzone__prompt">
              <span className="import-dropzone__main-text">
                Click to browse or drag & drop file here
              </span>
              <span className="import-dropzone__sub-text">
                Supports CSV, Excel (.xlsx, .xls)
              </span>
            </div>
          )}
        </div>

        {error && <div className="import-modal__error">{error}</div>}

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

export default ImportPlanModal;
