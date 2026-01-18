/**
 * Log severity levels following GCP Cloud Logging standards
 */
export type LogSeverity = 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR';

/**
 * Log entry structure
 */
export interface LogEntry {
  severity: LogSeverity;
  message: string;
  userId?: string;
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
  duration?: number;
  error?: Error;
  metadata?: Record<string, unknown>;
}

/**
 * Logger interface
 * Implementations: ConsoleLogger (development), GCPLogger (production)
 */
export interface Logger {
  /**
   * Logs a debug message (detailed traces)
   */
  debug(message: string, metadata?: Record<string, unknown>): void;

  /**
   * Logs an info message (success events)
   */
  info(message: string, metadata?: Record<string, unknown>): void;

  /**
   * Logs a warning message (suspicious activity)
   */
  warning(message: string, metadata?: Record<string, unknown>): void;

  /**
   * Logs an error message (failures)
   */
  error(message: string, error?: Error, metadata?: Record<string, unknown>): void;

  /**
   * Logs a structured log entry
   */
  log(entry: LogEntry): void;
}
