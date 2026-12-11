import axios from 'axios';

// Dynamic API base URL (uses relative /api handled by setupProxy for unified mobile & network access)
const getApiBaseUrl = () => {
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL.replace(/\/+$/, '');
  }
  return '/api';
};

// ============================================================
// Axios instance — points at Spring Boot backend
// ============================================================
const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — automatically omit Content-Type for FormData so browser sets boundary
api.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData) {
      if (config.headers) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — normalize errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data    = error?.response?.data;
    const message = data?.message || error.message || 'Something went wrong';
    const errors  = data?.errors  || null;
    const err     = new Error(message);
    err.fieldErrors = errors;
    err.status  = error?.response?.status;
    return Promise.reject(err);
  }
);

// ── Health ──────────────────────────────────────────────────
export const checkHealth = () => api.get('/health');

// ── Courses (Phase 2) ───────────────────────────────────────

export const getCourses = (includeArchived = false) =>
  api.get('/courses', { params: includeArchived ? { all: true } : {} });

export const getCourseById = (id) => api.get(`/courses/${id}`);

/** Get full real-time aggregated course progress detail (Phase 5) */
export const getCourseProgressDetail = (id) => api.get(`/courses/${id}/progress-detail`);

export const createCourse = (data) => api.post('/courses', data);

export const updateCourse = (id, data) => api.put(`/courses/${id}`, data);

export const archiveCourse = (id) => api.patch(`/courses/${id}/archive`);

export const unarchiveCourse = (id) => api.patch(`/courses/${id}/unarchive`);

export const rescheduleCourse = (id, startDate) =>
  api.post(`/courses/${id}/reschedule`, { startDate });

export const rescheduleCoursesBulk = (data) =>
  api.post('/courses/reschedule-bulk', data);

export const applyCourseLeave = (id, data) =>
  api.post(`/courses/${id}/leave`, data);

export const applyAllCoursesLeave = (data) =>
  api.post('/courses/leave-all', data);

// ── Leave Records Management ────────────────────────────────

export const getLeaveRecords = () => api.get('/leaves');

export const getLeaveRecord = (id) => api.get(`/leaves/${id}`);

export const updateLeaveRecord = (id, data) => api.put(`/leaves/${id}`, data);

export const deleteLeaveRecord = (id) => api.delete(`/leaves/${id}`);

export const deleteCourse = (id) => api.delete(`/courses/${id}`);

// ── Learning Days (Phase 3) ─────────────────────────────────

export const getCourseDays = (courseId) =>
  api.get(`/courses/${courseId}/days`);

export const getCourseDay = (courseId, dayId) =>
  api.get(`/courses/${courseId}/days/${dayId}`);

export const createCourseDay = (courseId, data) =>
  api.post(`/courses/${courseId}/days`, data);

export const updateCourseDay = (courseId, dayId, data) =>
  api.put(`/courses/${courseId}/days/${dayId}`, data);

export const completeCourseDay = (courseId, dayId) =>
  api.post(`/courses/${courseId}/days/${dayId}/complete`);

export const deleteCourseDay = (courseId, dayId) =>
  api.delete(`/courses/${courseId}/days/${dayId}`);

export const generateCourseDayPlan = (courseId, options = {}) =>
  api.post(`/courses/${courseId}/days/generate`, options);

export const importCourseDayPlan = (courseId, file, overwrite = true) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('overwrite', String(overwrite));

  return api.post(`/courses/${courseId}/days/import`, formData, {
    headers: {
      'Content-Type': undefined,
    },
  });
};

export const getSampleCsvUrl = (courseId) =>
  `${api.defaults.baseURL}/courses/${courseId}/days/template`;

// ── Tasks & Accountability (Phase 4) ────────────────────────

export const getTasksForDay = (dayId) =>
  api.get(`/days/${dayId}/tasks`);

export const createTask = (dayId, data) =>
  api.post(`/days/${dayId}/tasks`, data);

export const getTaskById = (taskId) =>
  api.get(`/tasks/${taskId}`);

export const updateTask = (taskId, data) =>
  api.put(`/tasks/${taskId}`, data);

export const deleteTask = (taskId) =>
  api.delete(`/tasks/${taskId}`);

/** Mark task as COMPLETED (persists completion timestamp) */
export const completeTask = (taskId) =>
  api.post(`/tasks/${taskId}/complete`);

/** Reset task to PENDING */
export const resetTask = (taskId) =>
  api.post(`/tasks/${taskId}/pending`);

/** Mark task as MISSED with mandatory accountability reason */
export const markTaskMissed = (taskId, data) =>
  api.post(`/tasks/${taskId}/miss`, data);

/** Get latest accountability record for a task */
export const getTaskAccountability = (taskId) =>
  api.get(`/tasks/${taskId}/accountability`);

// ── Dashboard Summary (Phase 4) ─────────────────────────────

export const getDashboardSummary = () =>
  api.get('/dashboard/summary');

// ── Activity History (Phase 6) ──────────────────────────────

export const getActivities = (params = {}) =>
  api.get('/activity', { params });

export const getRecentActivities = (limit = 5) =>
  api.get('/activity/recent', { params: { limit } });

// ── Calendar (Phase 6) ──────────────────────────────────────

export const getCalendarMonth = (month) =>
  api.get('/calendar', { params: month ? { month } : {} });

export const getCalendarDateDetail = (date) =>
  api.get(`/calendar/${date}`);

// ── Analytics & Accountability Insights (Phase 7) ───────────

export const getAnalyticsOverview = (params = {}) =>
  api.get('/analytics/overview', { params });

export default api;
