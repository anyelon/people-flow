import { GCPLogger } from './gcp-logger';

// Mock @google-cloud/logging
jest.mock('@google-cloud/logging', () => {
  const mockWrite = jest.fn().mockResolvedValue(undefined);
  const mockEntry = jest.fn((metadata, data) => ({ metadata, data }));
  const mockLog = jest.fn(() => ({
    entry: mockEntry,
    write: mockWrite,
  }));
  const mockLogging = jest.fn(() => ({
    log: mockLog,
  }));

  return {
    Logging: mockLogging,
  };
});

import { Logging } from '@google-cloud/logging';

describe('GCPLogger', () => {
  let gcpLogger: GCPLogger;
  let mockLoggingInstance: InstanceType<typeof Logging>;
  let mockLogInstance: ReturnType<InstanceType<typeof Logging>['log']>;
  let mockWrite: jest.Mock;
  let mockEntry: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Get mock instances
    mockLoggingInstance = new Logging({ projectId: 'test-project' });
    mockLogInstance = mockLoggingInstance.log('test-log');
    mockWrite = mockLogInstance.write;
    mockEntry = mockLogInstance.entry;

    gcpLogger = new GCPLogger({
      projectId: 'test-project',
      logName: 'test-log',
    });
  });

  describe('debug', () => {
    it('should write debug log entry to GCP', () => {
      // Act
      gcpLogger.debug('Debug message', { key: 'value' });

      // Assert
      expect(mockEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'DEBUG',
          resource: expect.any(Object),
        }),
        expect.objectContaining({
          message: 'Debug message',
          key: 'value',
          timestamp: expect.any(String),
        }),
      );
      expect(mockWrite).toHaveBeenCalled();
    });
  });

  describe('info', () => {
    it('should write info log entry to GCP', () => {
      // Act
      gcpLogger.info('Info message', { userId: 'user123' });

      // Assert
      expect(mockEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'INFO',
        }),
        expect.objectContaining({
          message: 'Info message',
          userId: 'user123',
        }),
      );
      expect(mockWrite).toHaveBeenCalled();
    });
  });

  describe('warning', () => {
    it('should write warning log entry to GCP', () => {
      // Act
      gcpLogger.warning('Warning message', { requestId: 'req123' });

      // Assert
      expect(mockEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'WARNING',
        }),
        expect.objectContaining({
          message: 'Warning message',
          requestId: 'req123',
        }),
      );
      expect(mockWrite).toHaveBeenCalled();
    });
  });

  describe('error', () => {
    it('should write error log entry to GCP with error details', () => {
      // Arrange
      const error = new Error('Test error');

      // Act
      gcpLogger.error('Error message', error, { errorCode: '500' });

      // Assert
      expect(mockEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'ERROR',
        }),
        expect.objectContaining({
          message: 'Error message',
          errorCode: '500',
          error: expect.objectContaining({
            message: 'Test error',
            stack: expect.any(String),
          }),
        }),
      );
      expect(mockWrite).toHaveBeenCalled();
    });

    it('should write error log entry without error object', () => {
      // Act
      gcpLogger.error('Error without exception');

      // Assert
      expect(mockEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'ERROR',
        }),
        expect.objectContaining({
          message: 'Error without exception',
        }),
      );
      expect(mockWrite).toHaveBeenCalled();
    });
  });

  describe('log', () => {
    it('should write structured log entry with all fields', () => {
      // Act
      gcpLogger.log({
        severity: 'INFO',
        message: 'Structured message',
        userId: 'user456',
        requestId: 'req789',
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        duration: 150,
        metadata: { customField: 'customValue' },
      });

      // Assert
      expect(mockEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'INFO',
        }),
        expect.objectContaining({
          message: 'Structured message',
          userId: 'user456',
          requestId: 'req789',
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
          duration: 150,
          customField: 'customValue',
        }),
      );
      expect(mockWrite).toHaveBeenCalled();
    });
  });
});
