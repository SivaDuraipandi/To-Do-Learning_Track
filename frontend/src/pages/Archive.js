import React, { useState, useEffect, useCallback } from 'react';
import PageContainer from '../components/layout/PageContainer';
import CourseCard from '../components/ui/CourseCard';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import CourseForm from '../components/ui/CourseForm';
import {
  getCourses,
  unarchiveCourse,
  deleteCourse,
  updateCourse,
} from '../services/api';
import './Archive.css';

const NO_CONFIRM = { show: false, id: null, name: '', action: null };

const Archive = () => {
  const [archivedCourses, setArchivedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  // Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formErrors, setFormErrors] = useState(null);

  // Confirmation dialog
  const [confirm, setConfirm] = useState(NO_CONFIRM);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchArchivedCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Pass true to get all courses including ARCHIVED
      const data = await getCourses(true);
      const archivedOnly = (data || []).filter((c) => c.status === 'ARCHIVED');
      setArchivedCourses(archivedOnly);
    } catch (err) {
      setError(err.message || 'Failed to load archived courses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArchivedCourses();
  }, [fetchArchivedCourses]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // ── Unarchive / Restore request ─────────────────────────────
  const handleUnarchiveRequest = (id) => {
    const course = archivedCourses.find((c) => c.id === id);
    setConfirm({
      show: true,
      id,
      name: course?.name || '',
      action: 'unarchive',
    });
  };

  // ── Delete request ──────────────────────────────────────────
  const handleDeleteRequest = (id, name) => {
    setConfirm({
      show: true,
      id,
      name,
      action: 'delete',
    });
  };

  // ── Confirm action ──────────────────────────────────────────
  const handleConfirmAction = async () => {
    setConfirmLoading(true);
    try {
      if (confirm.action === 'delete') {
        await deleteCourse(confirm.id);
        showToast(`Course "${confirm.name}" deleted permanently.`);
      } else if (confirm.action === 'unarchive') {
        await unarchiveCourse(confirm.id);
        showToast(`Course "${confirm.name}" restored to Active status! 🎉`);
      }
      setConfirm(NO_CONFIRM);
      await fetchArchivedCourses();
    } catch (err) {
      setError(err.message);
      setConfirm(NO_CONFIRM);
    } finally {
      setConfirmLoading(false);
    }
  };

  // ── Edit Modal ──────────────────────────────────────────────
  const openEditModal = (course) => {
    setEditingCourse({
      ...course,
      startDate: course.startDate,
      endDate: course.endDate || '',
    });
    setFormErrors(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (formLoading) return;
    setModalOpen(false);
    setEditingCourse(null);
    setFormErrors(null);
  };

  const handleFormSubmit = async (payload) => {
    setFormLoading(true);
    setFormErrors(null);
    try {
      await updateCourse(editingCourse.id, payload);
      closeModal();
      showToast('Course updated successfully.');
      await fetchArchivedCourses();
    } catch (err) {
      if (err.fieldErrors) {
        setFormErrors(err.fieldErrors);
      } else {
        setFormErrors({ _general: err.message });
      }
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <PageContainer>
      {/* Toast Notice */}
      {toast && (
        <div className="cd-notification cd-notification--success" style={{ marginBottom: 'var(--space-4)' }}>
          <span>✅</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="archive-header">
        <div>
          <h2 className="archive-header__title">📦 Course Archive</h2>
          <p className="archive-header__sub">
            All archived learning courses. You can restore them anytime or permanently delete them.
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="archive-stats page-grid-3 animate-slide-up">
        <StatCard
          icon="📦"
          label="Total Archived"
          value={archivedCourses.length}
          sub="Stored in archive"
          color="missed"
        />
        <StatCard
          icon="✅"
          label="100% Completed"
          value={archivedCourses.filter((c) => c.progress === 100).length}
          sub="Finished courses"
          color="completed"
        />
        <StatCard
          icon="📊"
          label="Average Progress"
          value={`${
            archivedCourses.length
              ? Math.round(
                  archivedCourses.reduce((a, c) => a + c.progress, 0) / archivedCourses.length
                )
              : 0
          }%`}
          sub="Overall completion"
          color="upcoming"
        />
      </div>

      {/* Loading state */}
      {loading && (
        <div className="courses-loading" style={{ marginTop: 'var(--space-6)' }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="courses-skeleton">
              <div className="skeleton courses-skeleton__title" />
              <div className="skeleton courses-skeleton__desc" />
              <div className="skeleton courses-skeleton__bar" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="courses-error" style={{ marginTop: 'var(--space-6)' }}>
          <div className="courses-error__icon">⚠️</div>
          <h3>Failed to load archived courses</h3>
          <p>{error}</p>
          <Button variant="primary" size="sm" onClick={fetchArchivedCourses}>
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && archivedCourses.length === 0 && (
        <div className="archive-empty fade-in">
          <div className="archive-empty__icon">📦</div>
          <h3>No Archived Courses</h3>
          <p>When you archive a course from the Courses page or Course details, it will appear here.</p>
        </div>
      )}

      {/* Archived Course Grid */}
      {!loading && !error && archivedCourses.length > 0 && (
        <div className="page-grid-2 courses-grid animate-slide-up" style={{ marginTop: 'var(--space-6)' }}>
          {archivedCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onEdit={openEditModal}
              onDelete={handleDeleteRequest}
              onUnarchive={handleUnarchiveRequest}
            />
          ))}
        </div>
      )}

      {/* Edit Course Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title="Edit Course"
        size="md"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={closeModal} disabled={formLoading}>
              Cancel
            </Button>
            <Button type="submit" form="archive-course-form" variant="primary" disabled={formLoading}>
              {formLoading ? 'Saving…' : 'Save Changes'}
            </Button>
          </>
        }
      >
        {formErrors?._general && (
          <div className="form-server-error">{formErrors._general}</div>
        )}
        <CourseForm
          initialData={editingCourse}
          onSubmit={handleFormSubmit}
          onCancel={closeModal}
          isLoading={formLoading}
          serverErrors={formErrors}
          formId="archive-course-form"
        />
      </Modal>

      {/* Confirm Action Dialog */}
      <Modal
        isOpen={confirm.show}
        onClose={() => !confirmLoading && setConfirm(NO_CONFIRM)}
        title={confirm.action === 'delete' ? 'Delete Course' : 'Restore Course'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(NO_CONFIRM)} disabled={confirmLoading}>
              Cancel
            </Button>
            <Button
              variant={confirm.action === 'delete' ? 'danger' : 'primary'}
              onClick={handleConfirmAction}
              disabled={confirmLoading}
            >
              {confirmLoading ? 'Please wait…' : confirm.action === 'delete' ? 'Delete' : 'Restore Course'}
            </Button>
          </>
        }
      >
        <div className="confirm-dialog">
          <div className="confirm-dialog__icon">
            {confirm.action === 'delete' ? '🗑️' : '📦'}
          </div>
          <p className="confirm-dialog__message">
            {confirm.action === 'delete' ? (
              <>
                Are you sure you want to <strong>permanently delete</strong> <em>"{confirm.name}"</em>? This action cannot be undone.
              </>
            ) : (
              <>
                Restore <em>"{confirm.name}"</em>? It will be moved back to your active course list.
              </>
            )}
          </p>
        </div>
      </Modal>
    </PageContainer>
  );
};

export default Archive;
