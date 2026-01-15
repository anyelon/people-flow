import type {
  UserPersonalInfo,
  UserProfessionalInfo,
  UserPreferences,
  UserSecurity,
  DashboardStats,
  TrendData,
  DepartmentData,
  PerformanceData,
} from './types';

/**
 * Sample user profile data
 */

export const sampleUserPersonal: UserPersonalInfo = {
  id: 'user-001',
  firstName: 'Sarah',
  lastName: 'Johnson',
  email: 'sarah.johnson@peopleflow.com',
  phone: '+1 (555) 123-4567',
  dateOfBirth: '1990-05-15',
  address: {
    street: '123 Main Street, Apt 4B',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94105',
    country: 'United States',
  },
  emergencyContact: {
    name: 'Michael Johnson',
    relationship: 'Spouse',
    phone: '+1 (555) 987-6543',
  },
};

export const sampleUserProfessional: UserProfessionalInfo = {
  employeeId: 'EMP-2024-001',
  department: 'Engineering',
  position: 'Senior Software Engineer',
  manager: 'David Chen',
  startDate: '2022-03-15',
  employmentType: 'full-time',
  workLocation: 'San Francisco HQ',
  salary: 145000,
  skills: [
    'TypeScript',
    'React',
    'Node.js',
    'AWS',
    'Docker',
    'PostgreSQL',
    'GraphQL',
    'Next.js',
  ],
  certifications: [
    {
      name: 'AWS Certified Solutions Architect',
      issuer: 'Amazon Web Services',
      issueDate: '2023-06-01',
      expiryDate: '2026-06-01',
    },
    {
      name: 'Professional Scrum Master I',
      issuer: 'Scrum.org',
      issueDate: '2022-09-15',
    },
  ],
};

export const sampleUserPreferences: UserPreferences = {
  language: 'English (US)',
  timezone: 'America/Los_Angeles',
  dateFormat: 'MM/DD/YYYY',
  notifications: {
    email: true,
    push: true,
    slack: true,
  },
  theme: 'system',
};

export const sampleUserSecurity: UserSecurity = {
  twoFactorEnabled: true,
  lastPasswordChange: '2025-10-15T14:30:00Z',
  activeSessions: [
    {
      id: 'session-001',
      device: 'Chrome on MacBook Pro',
      location: 'San Francisco, CA',
      lastActive: '2026-01-14T18:45:00Z',
    },
    {
      id: 'session-002',
      device: 'Safari on iPhone 15',
      location: 'San Francisco, CA',
      lastActive: '2026-01-14T16:20:00Z',
    },
  ],
  loginHistory: [
    {
      timestamp: '2026-01-14T08:30:00Z',
      ipAddress: '192.168.1.100',
      location: 'San Francisco, CA',
      device: 'Chrome on MacBook Pro',
      success: true,
    },
    {
      timestamp: '2026-01-13T09:15:00Z',
      ipAddress: '192.168.1.100',
      location: 'San Francisco, CA',
      device: 'Chrome on MacBook Pro',
      success: true,
    },
    {
      timestamp: '2026-01-12T22:45:00Z',
      ipAddress: '198.51.100.45',
      location: 'Unknown',
      device: 'Firefox on Windows',
      success: false,
    },
    {
      timestamp: '2026-01-12T08:20:00Z',
      ipAddress: '192.168.1.100',
      location: 'San Francisco, CA',
      device: 'Chrome on MacBook Pro',
      success: true,
    },
  ],
};

/**
 * Sample dashboard data
 */

export const sampleDashboardStats: DashboardStats = {
  totalEmployees: 247,
  totalDepartments: 8,
  avgTenure: 3.2,
  turnoverRate: 12.5,
};

export const sampleEmployeeTrend: TrendData[] = [
  { month: 'Jan', value: 220 },
  { month: 'Feb', value: 225 },
  { month: 'Mar', value: 230 },
  { month: 'Apr', value: 228 },
  { month: 'May', value: 235 },
  { month: 'Jun', value: 238 },
  { month: 'Jul', value: 242 },
  { month: 'Aug', value: 240 },
  { month: 'Sep', value: 245 },
  { month: 'Oct', value: 243 },
  { month: 'Nov', value: 246 },
  { month: 'Dec', value: 247 },
];

export const sampleTurnoverTrend: TrendData[] = [
  { month: 'Jan', value: 15.2 },
  { month: 'Feb', value: 14.8 },
  { month: 'Mar', value: 13.5 },
  { month: 'Apr', value: 14.1 },
  { month: 'May', value: 13.8 },
  { month: 'Jun', value: 12.9 },
  { month: 'Jul', value: 13.2 },
  { month: 'Aug', value: 12.5 },
  { month: 'Sep', value: 12.8 },
  { month: 'Oct', value: 12.3 },
  { month: 'Nov', value: 12.7 },
  { month: 'Dec', value: 12.5 },
];

export const sampleDepartmentData: DepartmentData[] = [
  { name: 'Engineering', count: 85, percentage: 34.4 },
  { name: 'Sales', count: 52, percentage: 21.1 },
  { name: 'Marketing', count: 38, percentage: 15.4 },
  { name: 'Product', count: 28, percentage: 11.3 },
  { name: 'HR', count: 15, percentage: 6.1 },
  { name: 'Finance', count: 12, percentage: 4.9 },
  { name: 'Operations', count: 10, percentage: 4.0 },
  { name: 'Legal', count: 7, percentage: 2.8 },
];

export const samplePerformanceData: PerformanceData[] = [
  {
    employeeId: 'EMP-001',
    name: 'Sarah Johnson',
    department: 'Engineering',
    score: 92,
    trend: 'up',
  },
  {
    employeeId: 'EMP-002',
    name: 'Michael Chen',
    department: 'Sales',
    score: 88,
    trend: 'up',
  },
  {
    employeeId: 'EMP-003',
    name: 'Emily Rodriguez',
    department: 'Marketing',
    score: 85,
    trend: 'stable',
  },
  {
    employeeId: 'EMP-004',
    name: 'James Wilson',
    department: 'Product',
    score: 90,
    trend: 'up',
  },
  {
    employeeId: 'EMP-005',
    name: 'Lisa Anderson',
    department: 'Engineering',
    score: 87,
    trend: 'down',
  },
  {
    employeeId: 'EMP-006',
    name: 'David Kim',
    department: 'Sales',
    score: 91,
    trend: 'up',
  },
  {
    employeeId: 'EMP-007',
    name: 'Amanda Taylor',
    department: 'HR',
    score: 86,
    trend: 'stable',
  },
  {
    employeeId: 'EMP-008',
    name: 'Robert Martinez',
    department: 'Finance',
    score: 89,
    trend: 'up',
  },
];
