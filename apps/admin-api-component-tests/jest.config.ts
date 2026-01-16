export default {
  displayName: 'admin-api-component-tests',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
      },
    ],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/admin-api-component-tests',
  testMatch: ['**/*.component.spec.ts'],
  testTimeout: 60000, // 60 seconds for Docker container operations
  maxWorkers: 1, // Run serially to prevent container conflicts
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.spec.ts', '!src/**/*.test.ts'],
};
