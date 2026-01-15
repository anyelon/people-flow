/**
 * User profile types
 */

export interface UserPersonalInfo {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
}

export interface UserProfessionalInfo {
  employeeId: string;
  department: string;
  position: string;
  manager: string;
  startDate: string;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
  workLocation: string;
  salary: number;
  skills: string[];
  certifications: Array<{
    name: string;
    issuer: string;
    issueDate: string;
    expiryDate?: string;
  }>;
}

export interface UserPreferences {
  language: string;
  timezone: string;
  dateFormat: string;
  notifications: {
    email: boolean;
    push: boolean;
    slack: boolean;
  };
  theme: 'light' | 'dark' | 'system';
}

export interface UserSecurity {
  twoFactorEnabled: boolean;
  lastPasswordChange: string;
  activeSessions: Array<{
    id: string;
    device: string;
    location: string;
    lastActive: string;
  }>;
  loginHistory: Array<{
    timestamp: string;
    ipAddress: string;
    location: string;
    device: string;
    success: boolean;
  }>;
}

/**
 * Dashboard analytics types
 */

export interface DashboardStats {
  totalEmployees: number;
  totalDepartments: number;
  avgTenure: number;
  turnoverRate: number;
}

export interface TrendData {
  month: string;
  value: number;
}

export interface DepartmentData {
  name: string;
  count: number;
  percentage: number;
}

export interface PerformanceData {
  employeeId: string;
  name: string;
  department: string;
  score: number;
  trend: 'up' | 'down' | 'stable';
}
