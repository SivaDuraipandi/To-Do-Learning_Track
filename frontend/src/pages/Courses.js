import React, { useState, useEffect, useCallback } from 'react';
import PageContainer from '../components/layout/PageContainer';
import CourseCard from '../components/ui/CourseCard';
import Modal from '../components/ui/Modal';
import CourseForm from '../components/ui/CourseForm';
import Button from '../components/ui/Button';
import {
  getCourses,
  createCourse,
  updateCourse,
  archiveCourse,
  unarchiveCourse,
  deleteCourse,
  applyAllCoursesLeave,
  getLeaveRecords,
  updateLeaveRecord,
  deleteLeaveRecord,
  rescheduleCoursesBulk,
  rescheduleCourse,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import './Courses.css';

// ── Confirmation dialog data shape ────────────────────────
const NO_CONFIRM = { show: false, id: null, name: '', action: null };

const STATUS_FILTERS = ['All', 'ACTIVE', 'COMPLETED', 'ARCHIVED'];

const Courses = () => {
  // Data state
  const [courses,   setCourses]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);

  // Filter
  const [filter, setFilter]   = useState('All');
  const [showArchived, setShowArchived] = useState(false);

  // Modal state
  const [modalOpen,    setModalOpen]    = useState(false);
  const [editingCourse, setEditingCourse] = useState(null); // null = create mode
  const [formLoading,  setFormLoading]  = useState(false);
  const [formErrors,   setFormErrors]   = useState(null);

  // Confirmation dialog
  const [confirm, setConfirm] = useState(NO_CONFIRM);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Global & Multi-Course Reschedule State
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState('all'); // 'all' | 'choose'
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [rescheduleStartDate, setRescheduleStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  // Global Leave / Study Pause State
  const { showToast } = useToast();
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveTab, setLeaveTab] = useState('apply'); // 'apply' | 'manage'
  const [leaveForm, setLeaveForm] = useState({
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: 'Work commitments',
  });
  const [leaveLoading, setLeaveLoading] = useState(false);

  // Manage Leaves List
  const [allLeaves, setAllLeaves] = useState([]);
  const [allLeavesLoading, setAllLeavesLoading] = useState(false);
  const [editingLeaveId, setEditingLeaveId] = useState(null);
  const [editLeaveForm, setEditLeaveForm] = useState({ startDate: '', endDate: '', reason: '' });

  const fetchLeaves = async () => {
    setAllLeavesLoading(true);
    try {
      const leaves = await getLeaveRecords();
      setAllLeaves(leaves || []);
    } catch (err) {
      console.error('Failed to load leaves:', err);
    } finally {
      setAllLeavesLoading(false);
    }
  };

  const openGlobalLeaveModal = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setLeaveForm({
      startDate: todayStr,
      endDate: todayStr,
      reason: 'Work commitments',
    });
    setLeaveTab('apply');
    setEditingLeaveId(null);
    setLeaveModalOpen(true);
    fetchLeaves();
  };

  const handleEditLeaveSubmit = async (leaveId) => {
    if (!editLeaveForm.startDate || !editLeaveForm.endDate) return;
    try {
      await updateLeaveRecord(leaveId, {
        startDate: editLeaveForm.startDate,
        endDate: editLeaveForm.endDate,
        reason: editLeaveForm.reason,
      });
      showToast('Leave updated successfully! 🏖️', 'success');
      setEditingLeaveId(null);
      fetchLeaves();
      fetchCourses();
    } catch (err) {
      showToast(err.message || 'Failed to update leave', 'error');
    }
  };

  const handleDeleteLeave = async (leaveId) => {
    try {
      await deleteLeaveRecord(leaveId);
      showToast('Leave record removed! 🗑️', 'success');
      fetchLeaves();
      fetchCourses();
    } catch (err) {
      showToast(err.message || 'Failed to delete leave', 'error');
    }
  };

  const handleConfirmGlobalLeave = async (e) => {
    if (e) e.preventDefault();
    if (!leaveForm.startDate || !leaveForm.endDate) return;
    setLeaveLoading(true);
    try {
      const start = new Date(leaveForm.startDate);
      const end = new Date(leaveForm.endDate);
      const diffDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);

      await applyAllCoursesLeave({
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        reason: leaveForm.reason || 'Work commitments',
      });
      showToast(`Global leave applied! All courses shifted forward by ${diffDays} day(s). 🏖️`, 'success');
      setLeaveModalOpen(false);
      await fetchCourses();
    } catch (err) {
      showToast(err.message || 'Failed to apply global leave', 'error');
    } finally {
      setLeaveLoading(false);
    }
  };

  const openGlobalRescheduleModal = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setRescheduleStartDate(todayStr);
    setRescheduleTarget('all');
    setSelectedCourseIds(activeCourses.map((c) => c.id));
    setRescheduleModalOpen(true);
  };

  const openCourseSpecificReschedule = (course) => {
    setRescheduleStartDate(course.startDate || new Date().toISOString().slice(0, 10));
    setRescheduleTarget('choose');
    setSelectedCourseIds([course.id]);
    setRescheduleModalOpen(true);
  };

  const handleToggleCourseSelection = (courseId) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleSelectAllCourses = () => {
    if (selectedCourseIds.length === activeCourses.length) {
      setSelectedCourseIds([]);
    } else {
      setSelectedCourseIds(activeCourses.map((c) => c.id));
    }
  };

  const handleQuickStartDate = (type) => {
    const d = new Date();
    if (type === 'today') {
      // today
    } else if (type === 'tomorrow') {
      d.setDate(d.getDate() + 1);
    } else if (type === 'next-monday') {
      const day = d.getDay();
      const diff = d.getDate() + (day === 0 ? 1 : (8 - day));
      d.setDate(diff);
    }
    setRescheduleStartDate(d.toISOString().slice(0, 10));
  };

  const handleConfirmGlobalReschedule = async (e) => {
    if (e) e.preventDefault();
    if (!rescheduleStartDate) return;
    if (rescheduleTarget === 'choose' && selectedCourseIds.length === 0) {
      showToast('Please select at least one course to reschedule', 'error');
      return;
    }

    setRescheduleLoading(true);
    try {
      const idsToSend = rescheduleTarget === 'choose' ? selectedCourseIds : null;
      await rescheduleCoursesBulk({
        startDate: rescheduleStartDate,
        courseIds: idsToSend,
      });
      const count = idsToSend ? idsToSend.length : activeCourses.length;
      showToast(`Successfully rescheduled ${count} course${count !== 1 ? 's' : ''} to start on ${rescheduleStartDate}! 🗓️`, 'success');
      setRescheduleModalOpen(false);
      fetchCourses();
    } catch (err) {
      showToast(err.message || 'Failed to reschedule courses', 'error');
    } finally {
      setRescheduleLoading(false);
    }
  };

  // ── Fetch ──────────────────────────────────────────────
  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const shouldIncludeArchived = showArchived || filter === 'ARCHIVED';
      const data = await getCourses(shouldIncludeArchived);
      setCourses(data);
    } catch (err) {
      setError(err.message || 'Failed to load courses. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, [showArchived, filter]);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  // ── Filtering ──────────────────────────────────────────
  const filtered = filter === 'All'
    ? courses
    : courses.filter(c => c.status === filter);

  const activeCourses = courses.filter(c => c.status !== 'ARCHIVED');
  const avgProgress   = activeCourses.length
    ? Math.round(activeCourses.reduce((a, c) => a + c.progress, 0) / activeCourses.length)
    : 0;

  // ── Modal helpers ──────────────────────────────────────
  const openCreateModal = () => {
    setEditingCourse(null);
    setFormErrors(null);
    setModalOpen(true);
  };

  const openEditModal = (course) => {
    // Adapt API response shape to form shape
    setEditingCourse({
      ...course,
      startDate: course.startDate,
      endDate:   course.endDate || '',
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

  // ── CRUD handlers ──────────────────────────────────────
  const handleFormSubmit = async (payload) => {
    setFormLoading(true);
    setFormErrors(null);
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, payload);
      } else {
        await createCourse(payload);
      }
      closeModal();
      await fetchCourses();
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

  const handleArchive = (id) => {
    const course = courses.find(c => c.id === id);
    setConfirm({
      show:   true,
      id,
      name:   course?.name || '',
      action: 'archive',
    });
  };

  const handleUnarchive = (id) => {
    const course = courses.find(c => c.id === id);
    setConfirm({
      show:   true,
      id,
      name:   course?.name || '',
      action: 'unarchive',
    });
  };

  const handleDeleteRequest = (id, name) => {
    setConfirm({ show: true, id, name, action: 'delete' });
  };

  const handleConfirmAction = async () => {
    setConfirmLoading(true);
    try {
      if (confirm.action === 'delete') {
        await deleteCourse(confirm.id);
      } else if (confirm.action === 'archive') {
        await archiveCourse(confirm.id);
      } else if (confirm.action === 'unarchive') {
        await unarchiveCourse(confirm.id);
      }
      setConfirm(NO_CONFIRM);
      await fetchCourses();
    } catch (err) {
      setError(err.message);
      setConfirm(NO_CONFIRM);
    } finally {
      setConfirmLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────
  return (
    <PageContainer>

      {/* Header */}
      <div className="courses-header">
        <div>
          <h2 className="courses-header__title">My Courses</h2>
          <p className="courses-header__sub">
            {activeCourses.length} active course{activeCourses.length !== 1 ? 's' : ''} · {avgProgress}% avg progress · Track your daily learning
          </p>
        </div>
        <div className="courses-header__actions">
          <Button
            variant="secondary"
            size="md"
            onClick={openGlobalRescheduleModal}
            icon="🗓️"
            title="Reschedule start dates for all or chosen courses"
          >
            Reschedule Courses
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={openGlobalLeaveModal}
            icon="🏖️"
            title="Pause all courses during a leave period"
          >
            Apply Leave / Pause
          </Button>
          <Button variant="primary" size="md" onClick={openCreateModal} icon="＋">
            Add Course
          </Button>
        </div>
      </div>

      {/* Status filter pills */}
      <div className="courses-filters">
        {STATUS_FILTERS.map(f => (
          <button
            key={f}
            className={`courses-filter-btn ${filter === f ? 'courses-filter-btn--active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'All' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* ── Loading ── */}
      {loading && (
        <div className="courses-loading">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="courses-skeleton">
              <div className="skeleton courses-skeleton__title" />
              <div className="skeleton courses-skeleton__desc" />
              <div className="skeleton courses-skeleton__bar" />
            </div>
          ))}
        </div>
      )}

      {/* ── Error ── */}
      {!loading && error && (
        <div className="courses-error">
          <div className="courses-error__icon">⚠️</div>
          <h3>Failed to load courses</h3>
          <p>{error}</p>
          <Button variant="primary" size="sm" onClick={fetchCourses}>
            Retry
          </Button>
        </div>
      )}

      {/* ── Empty state ── */}
      {!loading && !error && filtered.length === 0 && (
        <div className="courses-empty">
          {courses.length === 0 ? (
            <>
              <div className="courses-empty__icon">📚</div>
              <h3>No courses yet</h3>
              <p>Start by adding your first learning course.</p>
              <Button variant="primary" onClick={openCreateModal} icon="＋">
                Add Your First Course
              </Button>
            </>
          ) : (
            <>
              <div className="courses-empty__icon">🔍</div>
              <h3>No courses match this filter</h3>
              <p>Try selecting a different status.</p>
              <Button variant="ghost" size="sm" onClick={() => setFilter('All')}>
                Clear filter
              </Button>
            </>
          )}
        </div>
      )}

      {/* ── Course Grid ── */}
      {!loading && !error && filtered.length > 0 && (
        <div className="page-grid-2 courses-grid animate-slide-up">
          {filtered.map(course => (
            <CourseCard
              key={course.id}
              course={course}
              onEdit={openEditModal}
              onDelete={handleDeleteRequest}
              onArchive={handleArchive}
              onUnarchive={handleUnarchive}
              onReschedule={openCourseSpecificReschedule}
            />
          ))}
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingCourse ? `Edit Course` : 'Add New Course'}
        size="md"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={closeModal} disabled={formLoading}>
              Cancel
            </Button>
            <Button type="submit" form="course-form" variant="primary" disabled={formLoading}>
              {formLoading ? 'Saving…' : editingCourse ? 'Save Changes' : 'Create Course'}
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
          formId="course-form"
        />
      </Modal>

      {/* ── Confirm Delete/Archive/Restore Dialog ── */}
      <Modal
        isOpen={confirm.show}
        onClose={() => !confirmLoading && setConfirm(NO_CONFIRM)}
        title={confirm.action === 'delete' ? 'Delete Course' : confirm.action === 'unarchive' ? 'Restore Course' : 'Archive Course'}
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
              {confirmLoading
                ? 'Please wait…'
                : confirm.action === 'delete' ? 'Delete' : confirm.action === 'unarchive' ? 'Restore Course' : 'Archive'}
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
              <>Are you sure you want to <strong>permanently delete</strong> <em>"{confirm.name}"</em>? This cannot be undone.</>
            ) : confirm.action === 'unarchive' ? (
              <>Restore <em>"{confirm.name}"</em>? It will be returned to your active courses list.</>
            ) : (
              <>Archive <em>"{confirm.name}"</em>? It will be hidden from the main list but can be restored later.</>
            )}
          </p>
        </div>
      </Modal>

      {/* ── Global Leave / Study Pause Modal ── */}
      <Modal
        isOpen={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="🏖️ Global Leave / Study Pause"
        size="md"
        footer={
          leaveTab === 'apply' ? (
            <>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setLeaveModalOpen(false)}
                disabled={leaveLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="global-leave-form"
                variant="primary"
                disabled={leaveLoading}
                icon="🏖️"
              >
                {leaveLoading ? 'Applying Leave...' : 'Confirm Global Leave'}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLeaveModalOpen(false)}
            >
              Close
            </Button>
          )
        }
      >
        {/* Tab switcher */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
          <button
            type="button"
            className={`cf-tab-btn ${leaveTab === 'apply' ? 'active' : ''}`}
            onClick={() => setLeaveTab('apply')}
            style={{
              background: leaveTab === 'apply' ? 'var(--accent)' : 'transparent',
              color: leaveTab === 'apply' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 14px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            🏖️ Schedule Leave
          </button>
          <button
            type="button"
            className={`cf-tab-btn ${leaveTab === 'manage' ? 'active' : ''}`}
            onClick={() => setLeaveTab('manage')}
            style={{
              background: leaveTab === 'manage' ? 'var(--accent)' : 'transparent',
              color: leaveTab === 'manage' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 14px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            📋 Manage Leaves ({allLeaves.length})
          </button>
        </div>

        {leaveTab === 'apply' ? (
          <form id="global-leave-form" onSubmit={handleConfirmGlobalLeave} className="course-form">
            <div style={{ background: 'rgba(245, 158, 11, 0.08)', borderColor: 'rgba(245, 158, 11, 0.3)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px' }}>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Taking time off? Schedule your leave period.
                All {activeCourses.length} active course syllabus schedules and deadlines will automatically shift forward without marking paused days as missed.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div className="cf-field">
                <label className="cf-label" htmlFor="g-leave-start">
                  Leave Start Date <span className="cf-required">*</span>
                </label>
                <input
                  id="g-leave-start"
                  type="date"
                  className="cf-input"
                  value={leaveForm.startDate}
                  onChange={(e) => setLeaveForm((prev) => ({ ...prev, startDate: e.target.value }))}
                  required
                />
              </div>

              <div className="cf-field">
                <label className="cf-label" htmlFor="g-leave-end">
                  Leave End Date <span className="cf-required">*</span>
                </label>
                <input
                  id="g-leave-end"
                  type="date"
                  className="cf-input"
                  value={leaveForm.endDate}
                  min={leaveForm.startDate}
                  onChange={(e) => setLeaveForm((prev) => ({ ...prev, endDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="cf-field" style={{ marginBottom: '16px' }}>
              <label className="cf-label" htmlFor="g-leave-reason">
                Reason for Leave <span className="cf-required">*</span>
              </label>
              <select
                id="g-leave-reason"
                className="cf-input cf-select"
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm((prev) => ({ ...prev, reason: e.target.value }))}
              >
                <option value="Work commitments">Work commitments / Overtime</option>
                <option value="Family event / Vacation">Family event / Vacation</option>
                <option value="Health & Recovery">Health & Recovery / Sick leave</option>
                <option value="College / Exam preparation">College / Exam preparation</option>
                <option value="Travel / Trip">Travel / Trip</option>
                <option value="Personal Break">Personal Break</option>
              </select>
            </div>

            {/* Active Courses List Indicator */}
            {activeCourses.length > 0 && (
              <div style={{ padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '16px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Affected Active Courses ({activeCourses.length}):
                </span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {activeCourses.map((c) => (
                    <span
                      key={c.id}
                      style={{
                        fontSize: '11px',
                        fontWeight: '600',
                        background: 'var(--bg-surface)',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        border: '1px solid var(--border)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      📚 {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Preview banner */}
            {leaveForm.startDate && leaveForm.endDate && (
              <div style={{ padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px', color: 'var(--text-primary)' }}>
                🏖️ <strong>Summary:</strong> Pauses from <strong>{leaveForm.startDate}</strong> to <strong>{leaveForm.endDate}</strong> (
                {Math.max(1, Math.round((new Date(leaveForm.endDate) - new Date(leaveForm.startDate)) / (1000 * 60 * 60 * 24)) + 1)} days).
                All courses resume on <strong>{new Date(new Date(leaveForm.endDate).getTime() + 86400000).toISOString().slice(0, 10)}</strong>.
              </div>
            )}
          </form>
        ) : (
          <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
            {allLeavesLoading ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>Loading leaves...</p>
            ) : allLeaves.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px' }}>
                <span style={{ fontSize: '2rem' }}>🏖️</span>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px' }}>No active or past leaves recorded yet.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {allLeaves.map((l) => (
                  <div
                    key={l.id}
                    style={{
                      background: 'var(--bg-elevated)',
                      padding: '12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {editingLeaveId === l.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <div>
                            <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Start Date</label>
                            <input
                              type="date"
                              className="cf-input"
                              value={editLeaveForm.startDate}
                              onChange={(e) => setEditLeaveForm((prev) => ({ ...prev, startDate: e.target.value }))}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>End Date</label>
                            <input
                              type="date"
                              className="cf-input"
                              value={editLeaveForm.endDate}
                              min={editLeaveForm.startDate}
                              onChange={(e) => setEditLeaveForm((prev) => ({ ...prev, endDate: e.target.value }))}
                            />
                          </div>
                        </div>
                        <div>
                          <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Reason</label>
                          <input
                            type="text"
                            className="cf-input"
                            value={editLeaveForm.reason}
                            onChange={(e) => setEditLeaveForm((prev) => ({ ...prev, reason: e.target.value }))}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '4px' }}>
                          <Button size="sm" variant="ghost" onClick={() => setEditingLeaveId(null)}>Cancel</Button>
                          <Button size="sm" variant="primary" onClick={() => handleEditLeaveSubmit(l.id)}>Save</Button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <strong style={{ color: '#f59e0b', fontSize: '13px' }}>
                              🏖️ {l.startDate} → {l.endDate}
                            </strong>
                            {l.courseName && (
                              <span style={{ fontSize: '10px', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                                {l.courseName}
                              </span>
                            )}
                          </div>
                          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                            <strong>Reason:</strong> {l.reason || 'Personal Break'}
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setEditingLeaveId(l.id);
                              setEditLeaveForm({ startDate: l.startDate, endDate: l.endDate, reason: l.reason || '' });
                            }}
                            icon="✏️"
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDeleteLeave(l.id)}
                            icon="🗑️"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ── Global & Multi-Course Reschedule Modal ── */}
      <Modal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        title="🗓️ Reschedule Courses Start Date"
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRescheduleModalOpen(false)}
              disabled={rescheduleLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="global-reschedule-form"
              variant="primary"
              disabled={rescheduleLoading || (rescheduleTarget === 'choose' && selectedCourseIds.length === 0)}
              icon="🗓️"
            >
              {rescheduleLoading ? 'Rescheduling...' : 'Confirm Reschedule'}
            </Button>
          </>
        }
      >
        <form id="global-reschedule-form" onSubmit={handleConfirmGlobalReschedule} className="course-form">
          <div style={{ background: 'rgba(59, 130, 246, 0.08)', borderColor: 'rgba(59, 130, 246, 0.25)', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px' }}>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Choose a new start date for your courses. All learning days will shift forward/backward to align sequentially starting on this date.
            </p>
          </div>

          {/* Scope Selector: All vs Choose Specific */}
          <div className="cf-field" style={{ marginBottom: '16px' }}>
            <label className="cf-label">Which Courses to Reschedule?</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  background: rescheduleTarget === 'all' ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-elevated)',
                  border: `1.5px solid ${rescheduleTarget === 'all' ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '600',
                }}
              >
                <input
                  type="radio"
                  name="rescheduleScope"
                  checked={rescheduleTarget === 'all'}
                  onChange={() => {
                    setRescheduleTarget('all');
                    setSelectedCourseIds(activeCourses.map(c => c.id));
                  }}
                />
                <span>All Active Courses ({activeCourses.length})</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  background: rescheduleTarget === 'choose' ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-elevated)',
                  border: `1.5px solid ${rescheduleTarget === 'choose' ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '600',
                }}
              >
                <input
                  type="radio"
                  name="rescheduleScope"
                  checked={rescheduleTarget === 'choose'}
                  onChange={() => setRescheduleTarget('choose')}
                />
                <span>Choose Specific Courses</span>
              </label>
            </div>
          </div>

          {/* Course Checklist (if Choose Specific) */}
          {rescheduleTarget === 'choose' && (
            <div style={{ marginBottom: '16px', background: 'var(--bg-elevated)', padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Select Courses ({selectedCourseIds.length}/{activeCourses.length} selected):
                </span>
                <button
                  type="button"
                  onClick={handleSelectAllCourses}
                  style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                >
                  {selectedCourseIds.length === activeCourses.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '160px', overflowY: 'auto' }}>
                {activeCourses.map((c) => {
                  const isChecked = selectedCourseIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        background: isChecked ? 'var(--bg-surface)' : 'transparent',
                        border: `1px solid ${isChecked ? 'var(--accent)' : 'transparent'}`,
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleCourseSelection(c.id)}
                        />
                        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{c.name}</span>
                        {c.category && (
                          <span style={{ fontSize: '10px', background: 'var(--bg-elevated)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                            {c.category}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Starts: {c.startDate || 'Unset'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* New Start Date Picker */}
          <div className="cf-field" style={{ marginBottom: '16px' }}>
            <label className="cf-label" htmlFor="g-reschedule-start">
              New Course Start Date <span className="cf-required">*</span>
            </label>
            <input
              id="g-reschedule-start"
              type="date"
              className="cf-input"
              value={rescheduleStartDate}
              onChange={(e) => setRescheduleStartDate(e.target.value)}
              required
            />
          </div>

          {/* Quick Date Shortcuts */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="cd-quick-date-btn"
              onClick={() => handleQuickStartDate('today')}
              style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              📅 Today
            </button>
            <button
              type="button"
              className="cd-quick-date-btn"
              onClick={() => handleQuickStartDate('tomorrow')}
              style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              ☀️ Tomorrow
            </button>
            <button
              type="button"
              className="cd-quick-date-btn"
              onClick={() => handleQuickStartDate('next-monday')}
              style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              🗓️ Next Monday
            </button>
          </div>

          {/* Live Preview Summary */}
          {rescheduleStartDate && (
            <div style={{ padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px', color: 'var(--text-primary)' }}>
              🗓️ <strong>Summary:</strong> {rescheduleTarget === 'choose' ? selectedCourseIds.length : activeCourses.length} course(s) will start on <strong>{rescheduleStartDate}</strong>.
              Day 1 begins on <strong>{rescheduleStartDate}</strong> with day tasks following sequentially.
            </div>
          )}
        </form>
      </Modal>

    </PageContainer>
  );
};

export default Courses;
