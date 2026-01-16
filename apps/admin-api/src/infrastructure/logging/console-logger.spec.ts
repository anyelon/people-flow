import { ConsoleLogger } from './console-logger';
import { LogSeverity } from './logger.interface';

describe('ConsoleLogger', () => {
  let consoleLogger: ConsoleLogger;
  let consoleLogSpy: jest.SpyInstance;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogger = new ConsoleLogger();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('debug', () => {
    it('should log debug message with DEBUG severity', () => {
      // Act
      consoleLogger.debug('Debug message', { key: 'value' });

      // Assert
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[DEBUG]'),
        expect.stringContaining('Debug message'),
        expect.objectContaining({ key: 'value' })
      );
    });
  });

  describe('info', () => {
    it('should log info message with INFO severity', () => {
      // Act
      consoleLogger.info('Info message', { userId: 'user123' });

      // Assert
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[INFO]'),
        expect.stringContaining('Info message'),
        expect.objectContaining({ userId: 'user123' })
      );
    });
  });

  describe('warning', () => {
    it('should log warning message with WARNING severity', () => {
      // Act
      consoleLogger.warning('Warning message', { requestId: 'req123' });

      // Assert
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[WARNING]'),
        expect.stringContaining('Warning message'),
        expect.objectContaining({ requestId: 'req123' })
      );
    });
  });

  describe('error', () => {
    it('should log error message with ERROR severity', () => {
      // Arrange
      const error = new Error('Test error');

      // Act
      consoleLogger.error('Error message', error, { errorCode: '500' });

      // Assert
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[ERROR]'),
        expect.stringContaining('Error message'),
        expect.objectContaining({
          errorCode: '500',
          error: expect.objectContaining({
            message: 'Test error',
            stack: expect.any(String),
          }),
        })
      );
    });

    it('should log error message without error object', () => {
      // Act
      consoleLogger.error('Error without exception');

      // Assert
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[ERROR]'),
        expect.stringContaining('Error without exception'),
        undefined
      );
    });
  });

  describe('log', () => {
    it('should log structured entry with DEBUG severity', () => {
      // Act
      consoleLogger.log({
        severity: 'DEBUG',
        message: 'Structured debug',
        userId: 'user456',
        requestId: 'req789',
      });

      // Assert
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[DEBUG]'),
        expect.stringContaining('Structured debug'),
        expect.objectContaining({
          userId: 'user456',
          requestId: 'req789',
        })
      );
    });

    it('should log structured entry with INFO severity', () => {
      // Act
      consoleLogger.log({
        severity: 'INFO',
        message: 'Structured info',
        duration: 150,
      });

      // Assert
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('[INFO]'),
        expect.stringContaining('Structured info'),
        expect.objectContaining({
          duration: 150,
        })
      );
    });

    it('should log structured entry with ERROR severity', () => {
      // Arrange
      const error = new Error('Structured error');

      // Act
      consoleLogger.log({
        severity: 'ERROR',
        message: 'Structured error message',
        error,
        ipAddress: '192.168.1.1',
      });

      // Assert
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[ERROR]'),
        expect.stringContaining('Structured error message'),
        expect.objectContaining({
          ipAddress: '192.168.1.1',
          error: expect.objectContaining({
            message: 'Structured error',
            stack: expect.any(String),
          }),
        })
      );
    });
  });
});
