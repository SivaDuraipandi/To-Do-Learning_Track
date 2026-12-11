import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

jest.mock('./services/api', () => ({
  __esModule: true,
  default: { defaults: { baseURL: '/api' } },
  checkHealth: jest.fn(() => Promise.resolve({ status: 'UP' })),
  getDashboardSummary: jest.fn(() =>
    Promise.resolve({
      overallProgress: 0,
      overallDayProgress: 0,
      completedTasks: 0,
      totalTasks: 0,
      pendingTasks: 0,
      missedTasks: 0,
      todayLearningDays: [],
      todayTasks: [],
      courses: [],
      weeklySummary: [],
      streak: 0,
    })
  ),
  getRecentActivities: jest.fn(() => Promise.resolve([])),
  getCourses: jest.fn(() => Promise.resolve([])),
}));

jest.mock('./services/alertScheduler', () => ({
  initAlertScheduler: jest.fn(() => () => {}),
}));

test('renders LearnTrack application shell', async () => {
  render(<App />);
  await waitFor(() => {
    expect(screen.getByText(/LearnTrack/i)).toBeInTheDocument();
  });
});
