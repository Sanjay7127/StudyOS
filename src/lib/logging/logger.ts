/**
 * Structured Logger for Production
 * Environment-aware logging with context support
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  service: string;
  environment: string;
  context?: LogContext;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

class Logger {
  private service: string;
  private environment: string;
  private minLevel: number;

  constructor(config?: { service?: string; level?: LogLevel }) {
    this.service = config?.service || 'studyos';
    this.environment = process.env.NODE_ENV || 'development';
    this.minLevel = LOG_LEVELS[config?.level || (process.env.LOG_LEVEL as LogLevel) || 'info'];
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= this.minLevel;
  }

  private formatEntry(level: LogLevel, message: string, context?: LogContext): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      service: this.service,
      environment: this.environment,
      ...(context && Object.keys(context).length > 0 ? { context } : {}),
    };
  }

  private output(entry: LogEntry): void {
    // In production, output structured JSON for log aggregation
    if (this.environment === 'production') {
      const output = JSON.stringify(entry);
      switch (entry.level) {
        case 'error':
          console.error(output);
          break;
        case 'warn':
          console.warn(output);
          break;
        default:
          console.log(output);
      }
    } else {
      // In development, output human-readable format
      const contextStr = entry.context
        ? ` ${JSON.stringify(entry.context)}`
        : '';
      const prefix = `[${entry.timestamp}] [${entry.level.toUpperCase()}]`;

      switch (entry.level) {
        case 'error':
          console.error(`${prefix} ${entry.message}${contextStr}`);
          break;
        case 'warn':
          console.warn(`${prefix} ${entry.message}${contextStr}`);
          break;
        case 'debug':
          console.debug(`${prefix} ${entry.message}${contextStr}`);
          break;
        default:
          console.log(`${prefix} ${entry.message}${contextStr}`);
      }
    }
  }

  debug(message: string, context?: LogContext): void {
    if (this.shouldLog('debug')) {
      this.output(this.formatEntry('debug', message, context));
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.shouldLog('info')) {
      this.output(this.formatEntry('info', message, context));
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.shouldLog('warn')) {
      this.output(this.formatEntry('warn', message, context));
    }
  }

  error(message: string, context?: LogContext): void {
    if (this.shouldLog('error')) {
      // Extract error details if error object is in context
      const enrichedContext = { ...context };
      if (context?.error instanceof Error) {
        enrichedContext.errorName = context.error.name;
        enrichedContext.errorMessage = context.error.message;
        if (this.environment !== 'production') {
          enrichedContext.errorStack = context.error.stack;
        }
        delete enrichedContext.error;
      }
      this.output(this.formatEntry('error', message, enrichedContext));
    }
  }

  /**
   * Create a child logger with additional context
   */
  child(defaultContext: LogContext): {
    debug: (message: string, context?: LogContext) => void;
    info: (message: string, context?: LogContext) => void;
    warn: (message: string, context?: LogContext) => void;
    error: (message: string, context?: LogContext) => void;
  } {
    return {
      debug: (message: string, context?: LogContext) =>
        this.debug(message, { ...defaultContext, ...context }),
      info: (message: string, context?: LogContext) =>
        this.info(message, { ...defaultContext, ...context }),
      warn: (message: string, context?: LogContext) =>
        this.warn(message, { ...defaultContext, ...context }),
      error: (message: string, context?: LogContext) =>
        this.error(message, { ...defaultContext, ...context }),
    };
  }
}

// Singleton instance
export const logger = new Logger();

// Export for custom instances
export { Logger };
export type { LogLevel, LogContext, LogEntry };
