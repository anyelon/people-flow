import { Logger, LogEntry } from './logger.interface';

/**
 * Console logger for development environment
 * Outputs structured logs to console with color coding
 */
export class ConsoleLogger implements Logger {
  /**
   * Logs a debug message
   */
  debug(message: string, metadata?: Record<string, unknown>): void {
    this.log({
      severity: 'DEBUG',
      message,
      metadata,
    });
  }

  /**
   * Logs an info message
   */
  info(message: string, metadata?: Record<string, unknown>): void {
    this.log({
      severity: 'INFO',
      message,
      metadata,
    });
  }

  /**
   * Logs a warning message
   */
  warning(message: string, metadata?: Record<string, unknown>): void {
    this.log({
      severity: 'WARNING',
      message,
      metadata,
    });
  }

  /**
   * Logs an error message
   */
  error(message: string, error?: Error, metadata?: Record<string, unknown>): void {
    this.log({
      severity: 'ERROR',
      message,
      error,
      metadata,
    });
  }

  /**
   * Logs a structured log entry
   */
  log(entry: LogEntry): void {
    const timestamp = new Date().toISOString();
    const severityLabel = `[${entry.severity}]`;

    const logData = {
      ...entry.metadata,
      userId: entry.userId,
      requestId: entry.requestId,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      duration: entry.duration,
    };

    // Add error details if present
    if (entry.error) {
      Object.assign(logData, {
        error: {
          message: entry.error.message,
          stack: entry.error.stack,
          name: entry.error.name,
        },
      });
    }

    // Remove undefined values
    const cleanedLogData = Object.fromEntries(
      Object.entries(logData).filter(([_, value]) => value !== undefined)
    );

    const logOutput = `${timestamp} ${severityLabel} ${entry.message}`;

    if (entry.severity === 'ERROR') {
      console.error(
        logOutput,
        Object.keys(cleanedLogData).length > 0 ? cleanedLogData : undefined
      );
    } else {
      console.log(
        logOutput,
        Object.keys(cleanedLogData).length > 0 ? cleanedLogData : undefined
      );
    }
  }
}
