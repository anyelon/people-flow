import * as fs from 'fs';
import * as os from 'os';

/**
 * Detect Docker socket location for testcontainers
 * Supports Docker Desktop, Rancher Desktop, and Colima
 */
function detectDockerSocket(): string | undefined {
  const possibleSockets = [
    '/var/run/docker.sock', // Standard Docker
    `${os.homedir()}/.rd/docker.sock`, // Rancher Desktop
    `${os.homedir()}/.colima/default/docker.sock`, // Colima
    `${os.homedir()}/.docker/run/docker.sock`, // Docker Desktop (macOS)
  ];

  for (const socket of possibleSockets) {
    if (fs.existsSync(socket)) {
      return `unix://${socket}`;
    }
  }

  return undefined;
}

// Set DOCKER_HOST for testcontainers if not already set
const dockerSocket = detectDockerSocket();
if (dockerSocket && !process.env.DOCKER_HOST) {
  process.env.DOCKER_HOST = dockerSocket;
  console.log(`[Jest Setup] Using Docker socket: ${dockerSocket}`);
} else if (!dockerSocket) {
  console.warn(
    '[Jest Setup] WARNING: Docker socket not found. Component tests will fail. Please ensure Docker is running.',
  );
}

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
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/*.test.ts',
  ],
};
