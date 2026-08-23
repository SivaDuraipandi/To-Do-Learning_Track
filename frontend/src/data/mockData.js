// ============================================================
// Mock Data — Phase 1
// Central source of all UI data. Replace with API calls in Phase 2+.
// ============================================================

export const mockUser = {
  name: 'Rahul',
  streak: 14,
  overallProgress: 67,
};

export const mockStats = {
  completed: 42,
  upcoming: 18,
  missed: 5,
  today: 3,
};

export const mockTodayTasks = [
  {
    id: 1,
    day: 17,
    course: 'Python',
    topic: 'Functions & Recursion',
    duration: 90,
    status: 'today',
    category: 'Coding',
  },
  {
    id: 2,
    day: 12,
    course: 'Aptitude',
    topic: 'Time & Work Problems',
    duration: 45,
    status: 'today',
    category: 'Aptitude',
  },
  {
    id: 3,
    day: 8,
    course: 'SQL',
    topic: 'Joins and Subqueries',
    duration: 60,
    status: 'today',
    category: 'SQL',
  },
];

export const mockWeeklySummary = [
  { day: 'Mon', minutes: 90 },
  { day: 'Tue', minutes: 120 },
  { day: 'Wed', minutes: 75 },
  { day: 'Thu', minutes: 150 },
  { day: 'Fri', minutes: 60 },
  { day: 'Sat', minutes: 180 },
  { day: 'Sun', minutes: 0 },
];

export const mockCourses = [
  {
    id: 'placement-prep',
    title: 'Placement Preparation',
    emoji: '🎯',
    totalDays: 60,
    completedDays: 41,
    progress: 68,
    category: 'Mixed',
    status: 'active',
    description: 'Comprehensive placement preparation covering aptitude, coding, and communication.',
    startDate: '2024-10-01',
  },
  {
    id: 'python',
    title: 'Python Programming',
    emoji: '🐍',
    totalDays: 30,
    completedDays: 19,
    progress: 65,
    category: 'Coding',
    status: 'active',
    description: 'From basics to advanced Python — data structures, OOP, file I/O, and more.',
    startDate: '2024-10-10',
  },
  {
    id: 'sql',
    title: 'SQL Mastery',
    emoji: '🗄️',
    totalDays: 20,
    completedDays: 10,
    progress: 50,
    category: 'SQL',
    status: 'active',
    description: 'Learn SQL from basics to advanced queries, joins, indexes, and optimization.',
    startDate: '2024-10-15',
  },
  {
    id: 'aptitude',
    title: 'Aptitude & Reasoning',
    emoji: '🧠',
    totalDays: 45,
    completedDays: 32,
    progress: 72,
    category: 'Aptitude',
    status: 'active',
    description: 'Quantitative aptitude, logical reasoning, and verbal ability for competitive exams.',
    startDate: '2024-10-05',
  },
];

// Build day plan for a given course
const generateDayPlan = (courseId, totalDays, completedDays) => {
  const topics = {
    python: [
      'Variables & Data Types', 'Control Flow', 'Functions Basics', 'Lists & Tuples',
      'Dictionaries & Sets', 'String Manipulation', 'File I/O', 'OOP Basics', 'Classes & Objects',
      'Inheritance', 'Exception Handling', 'Modules & Packages', 'List Comprehensions',
      'Lambda Functions', 'Map, Filter, Reduce', 'Generators', 'Decorators',
      'Functions & Recursion', 'Binary Search', 'Sorting Algorithms', 'Linked Lists',
      'Stacks & Queues', 'Trees', 'Graphs Intro', 'BFS & DFS', 'Dynamic Programming',
      'Regular Expressions', 'Threading', 'API Calls', 'Project Day',
    ],
    sql: [
      'Intro to SQL & Databases', 'SELECT Basics', 'WHERE Clause', 'Sorting & Limiting',
      'Aggregations', 'GROUP BY & HAVING', 'INNER JOIN', 'LEFT & RIGHT JOIN',
      'FULL OUTER JOIN', 'Subqueries', 'Nested Queries', 'CASE Statements',
      'Window Functions', 'CTEs', 'Indexes', 'Transactions', 'Views',
      'Stored Procedures', 'Query Optimization', 'Capstone Project',
    ],
    aptitude: [
      'Number System', 'HCF & LCM', 'Percentages', 'Profit & Loss', 'Simple Interest',
      'Compound Interest', 'Ratio & Proportion', 'Time & Work', 'Time & Distance',
      'Average', 'Series Completion', 'Blood Relations', 'Directions', 'Seating Arrangement',
      'Syllogisms', 'Coding-Decoding', 'Reading Comprehension I', 'Reading Comprehension II',
      'Sentence Correction', 'Para Jumbles', 'Critical Reasoning', 'Data Interpretation I',
      'Data Interpretation II', 'Permutations', 'Combinations', 'Probability',
      'Pipes & Cisterns', 'Clocks & Calendars', 'Inequalities', 'Mock Test I',
      'Mock Test II', 'Mock Test III', 'Mock Test IV', 'Mock Test V',
      'Revision Day I', 'Revision Day II', 'Revision Day III', 'Revision Day IV',
      'Revision Day V', 'Capstone Exam Prep', 'Final Mock', 'Speed Maths',
      'Shortcut Techniques', 'Practice Set A', 'Practice Set B',
    ],
    'placement-prep': Array.from({ length: 60 }, (_, i) => `Day ${i + 1} — Placement Topic`),
  };

  const topicList = topics[courseId] || Array.from({ length: totalDays }, (_, i) => `Topic ${i + 1}`);

  return Array.from({ length: totalDays }, (_, i) => {
    const dayNum = i + 1;
    let status;
    if (dayNum < completedDays) status = 'completed';
    else if (dayNum === completedDays) status = 'completed';
    else if (dayNum === completedDays + 1) status = 'today';
    else status = 'upcoming';
    // Simulate 2 missed days
    if ([completedDays - 3, completedDays - 7].includes(dayNum) && dayNum > 0) status = 'missed';

    return {
      day: dayNum,
      topic: topicList[i] || `Topic ${dayNum}`,
      status,
      duration: [45, 60, 75, 90, 120][dayNum % 5],
    };
  });
};

export const mockCourseDetails = mockCourses.reduce((acc, course) => {
  acc[course.id] = {
    ...course,
    dayPlan: generateDayPlan(course.id, course.totalDays, course.completedDays),
    stats: {
      completed: course.completedDays,
      today: 1,
      upcoming: course.totalDays - course.completedDays - 1,
      missed: 2,
    },
  };
  return acc;
}, {});

// Calendar data — current month
const today = new Date();
export const mockCalendarEvents = {};

// Simulate 15 completed days in the past
for (let i = 1; i <= today.getDate() - 1; i++) {
  const d = new Date(today.getFullYear(), today.getMonth(), i);
  if (d.getDay() !== 0) { // skip Sundays
    mockCalendarEvents[`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`] =
      i % 7 === 0 ? 'missed' : 'completed';
  }
}
// Today
mockCalendarEvents[`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`] = 'today';
// Upcoming
for (let i = today.getDate() + 1; i <= 28; i++) {
  mockCalendarEvents[`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`] = 'upcoming';
}

// Analytics
export const mockAnalytics = {
  totalMinutes: 3420,
  avgDailyMinutes: 87,
  longestStreak: 18,
  currentStreak: 14,
  weeklyData: [
    { week: 'Wk 1', minutes: 420 },
    { week: 'Wk 2', minutes: 560 },
    { week: 'Wk 3', minutes: 390 },
    { week: 'Wk 4', minutes: 610 },
    { week: 'Wk 5', minutes: 480 },
    { week: 'Wk 6', minutes: 720 },
  ],
  categoryBreakdown: [
    { name: 'Aptitude',      hours: 24, progress: 72, color: '#06b6d4' },
    { name: 'Coding',        hours: 19, progress: 65, color: '#6366f1' },
    { name: 'SQL',           hours: 10, progress: 50, color: '#38bdf8' },
    { name: 'Communication', hours: 6,  progress: 40, color: '#a855f7' },
  ],
  completionRate: 89,
  missedTasks: 5,
  totalCompleted: 42,
};

// Activity history
export const mockActivity = [
  { id: 1, date: '2024-10-19', time: '09:15', course: 'Python', topic: 'Lambda Functions', duration: 75, status: 'completed', day: 16 },
  { id: 2, date: '2024-10-19', time: '11:00', course: 'Aptitude', topic: 'Probability', duration: 45, status: 'completed', day: 31 },
  { id: 3, date: '2024-10-18', time: '10:00', course: 'SQL', topic: 'Window Functions', duration: 60, status: 'completed', day: 9 },
  { id: 4, date: '2024-10-18', time: '14:30', course: 'Aptitude', topic: 'Permutations', duration: 45, status: 'completed', day: 30 },
  { id: 5, date: '2024-10-17', time: '09:00', course: 'Python', topic: 'Generators', duration: 90, status: 'completed', day: 15 },
  { id: 6, date: '2024-10-17', time: '16:00', course: 'SQL', topic: 'CTEs', duration: 60, status: 'missed', day: 8 },
  { id: 7, date: '2024-10-16', time: '09:30', course: 'Python', topic: 'Decorators', duration: 90, status: 'completed', day: 14 },
  { id: 8, date: '2024-10-16', time: '13:00', course: 'Aptitude', topic: 'Combinations', duration: 45, status: 'completed', day: 29 },
  { id: 9, date: '2024-10-15', time: '10:00', course: 'SQL', topic: 'Subqueries', duration: 60, status: 'completed', day: 7 },
  { id: 10, date: '2024-10-15', time: '15:00', course: 'Python', topic: 'Map, Filter, Reduce', duration: 75, status: 'completed', day: 13 },
  { id: 11, date: '2024-10-14', time: '09:00', course: 'Aptitude', topic: 'Data Interpretation II', duration: 60, status: 'completed', day: 28 },
  { id: 12, date: '2024-10-14', time: '14:00', course: 'SQL', topic: 'CASE Statements', duration: 60, status: 'completed', day: 6 },
];
