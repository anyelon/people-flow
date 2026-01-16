import { Logging, Log } from '@google-cloud/logging';
import { Logger, LogEntry } from './logger.interface';

export interface GCPLoggerConfig {
  projectId: string;
  logName: string;
}

/**
 * GCP Cloud Logging logger for production environment
 * Writes structured logs to Google Cloud Logging
 */
export class GCPLogger implements Logger {
  private gcpLog: Log;

  constructor(config: GCPLoggerConfig) {
    const logging = new Logging({
      projectId: config.projectId,
    });

    this.gcpLog = logging.log(config.logName);
  }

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
   * Logs a structured log entry to GCP Cloud Logging
   */
  log(entry: LogEntry): void {
    const metadata = {
      severity: entry.severity,
      resource: {
        type: 'global',
      },
    };

    const data = {
      message: entry.message,
      userId: entry.userId,
      requestId: entry.requestId,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      duration: entry.duration,
      timestamp: new Date().toISOString(),
      ...entry.metadata,
    };

    // Add error details if present
    if (entry.error) {
      Object.assign(data, {
        error: {
          message: entry.error.message,
          stack: entry.error.stack,
          name: entry.error.name,
        },
      });
    }

    // Remove undefined values
    const cleanedData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined)
    );

    const logEntry = this.gcpLog.entry(metadata, cleanedData);

    // Write to GCP (async, but we don't await to avoid blocking)
    this.gcpLog.write(logEntry).catch((error) => {
      console.error('Failed to write log to GCP:', error);
    });
  }
}
