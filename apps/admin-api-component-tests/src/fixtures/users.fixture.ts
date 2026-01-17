/**
 * User test fixtures
 * Provides consistent test data for user entities in component tests
 */

/**
 * User fixture data matching UserProfile schema from data-model.md
 */
export interface UserFixture {
  firebaseUID: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarURL?: string;
  role: string;
  status: 'active' | 'suspended' | 'deleted';
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Admin user fixture
 * Full system access
 */
export const ADMIN_USER: UserFixture = {
  firebaseUID: 'admin-test-uid-001',
  email: 'admin@test.com',
  firstName: 'Admin',
  lastName: 'User',
  displayName: 'Admin User',
  avatarURL: 'https://example.com/avatars/admin.jpg',
  role: 'admin',
  status: 'active',
  metadata: {
    department: 'IT',
    employeeId: 'EMP001',
  },
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Regular user fixture
 * Standard user permissions
 */
export const REGULAR_USER: UserFixture = {
  firebaseUID: 'user-test-uid-002',
  email: 'user@test.com',
  firstName: 'Regular',
  lastName: 'User',
  displayName: 'Regular User',
  avatarURL: 'https://example.com/avatars/user.jpg',
  role: 'user',
  status: 'active',
  metadata: {
    department: 'Sales',
    employeeId: 'EMP002',
  },
  createdAt: new Date('2024-01-02T00:00:00Z'),
  updatedAt: new Date('2024-01-02T00:00:00Z'),
};

/**
 * Guest user fixture
 * Read-only access
 */
export const GUEST_USER: UserFixture = {
  firebaseUID: 'guest-test-uid-003',
  email: 'guest@test.com',
  firstName: 'Guest',
  lastName: 'User',
  displayName: 'Guest User',
  role: 'guest',
  status: 'active',
  metadata: {
    accessLevel: 'temporary',
  },
  createdAt: new Date('2024-01-03T00:00:00Z'),
  updatedAt: new Date('2024-01-03T00:00:00Z'),
};

/**
 * Suspended user fixture
 * Account temporarily disabled
 */
export const SUSPENDED_USER: UserFixture = {
  firebaseUID: 'suspended-test-uid-004',
  email: 'suspended@test.com',
  firstName: 'Suspended',
  lastName: 'User',
  displayName: 'Suspended User',
  role: 'user',
  status: 'suspended',
  metadata: {
    suspensionReason: 'Policy violation',
    suspendedAt: '2024-06-15T00:00:00Z',
  },
  createdAt: new Date('2024-01-04T00:00:00Z'),
  updatedAt: new Date('2024-06-15T00:00:00Z'),
};

/**
 * Deleted user fixture
 * Soft-deleted account
 */
export const DELETED_USER: UserFixture = {
  firebaseUID: 'deleted-test-uid-005',
  email: 'deleted@test.com',
  firstName: 'Deleted',
  lastName: 'User',
  displayName: 'Deleted User',
  role: 'user',
  status: 'deleted',
  metadata: {
    deletedAt: '2024-06-20T00:00:00Z',
    deletionReason: 'User requested account deletion',
  },
  createdAt: new Date('2024-01-05T00:00:00Z'),
  updatedAt: new Date('2024-06-20T00:00:00Z'),
};

/**
 * User without avatar
 * Tests optional fields
 */
export const USER_WITHOUT_AVATAR: UserFixture = {
  firebaseUID: 'no-avatar-test-uid-006',
  email: 'noavatar@test.com',
  firstName: 'No',
  lastName: 'Avatar',
  displayName: 'No Avatar User',
  role: 'user',
  status: 'active',
  createdAt: new Date('2024-01-06T00:00:00Z'),
  updatedAt: new Date('2024-01-06T00:00:00Z'),
};

/**
 * User with minimal metadata
 * Tests minimal valid user
 */
export const MINIMAL_USER: UserFixture = {
  firebaseUID: 'minimal-test-uid-007',
  email: 'minimal@test.com',
  firstName: 'Min',
  lastName: 'User',
  displayName: 'Min User',
  role: 'guest',
  status: 'active',
  createdAt: new Date('2024-01-07T00:00:00Z'),
  updatedAt: new Date('2024-01-07T00:00:00Z'),
};

/**
 * Simplified user references for component tests
 * These contain just the essential fields needed for authentication tests
 */
export const adminUser = {
  email: 'admin@test.com',
  role: 'admin',
};

export const regularUser = {
  email: 'regular@test.com',
  role: 'user',
};

export const guestUser = {
  email: 'guest@test.com',
  role: 'guest',
};

/**
 * Collection of all user fixtures
 */
export const ALL_USER_FIXTURES: UserFixture[] = [
  ADMIN_USER,
  REGULAR_USER,
  GUEST_USER,
  SUSPENDED_USER,
  DELETED_USER,
  USER_WITHOUT_AVATAR,
  MINIMAL_USER,
];

/**
 * Collection of active users only
 */
export const ACTIVE_USER_FIXTURES: UserFixture[] = [
  ADMIN_USER,
  REGULAR_USER,
  GUEST_USER,
  USER_WITHOUT_AVATAR,
  MINIMAL_USER,
];

/**
 * Create a custom user fixture with overrides
 * Useful for generating dynamic test data
 */
export function createUserFixture(
  overrides: Partial<UserFixture> = {},
): UserFixture {
  const timestamp = new Date();
  const random = Math.random().toString(36).substring(2, 8);

  return {
    firebaseUID: `test-uid-${random}`,
    email: `user-${random}@test.com`,
    firstName: 'Test',
    lastName: 'User',
    displayName: 'Test User',
    role: 'user',
    status: 'active',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

/**
 * Create multiple custom user fixtures
 */
export function createUserFixtures(
  count: number,
  overrides: Partial<UserFixture> = {},
): UserFixture[] {
  return Array.from({ length: count }, () => createUserFixture(overrides));
}
