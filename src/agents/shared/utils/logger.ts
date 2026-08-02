/**
 * Agent Logger Utility
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  agentType?: string;
  runId?: string;
  message: string;
  data?: Record<string, unknown>;
}

export interface Logger {
  debug(message: string, data?: Record<string, unknown>): void;
  info(message: string, data?: Record<string, unknown>): void;
  warn(message: string, data?: Record<string, unknown>): void;
  error(message: string, data?: Record<string, unknown>): void;
  setContext(context: { agentType?: string; runId?: string }): void;
  getLogs(): LogEntry[];
  clearLogs(): void;
}

class AgentLogger implements Logger {
  private logs: LogEntry[] = [];
  private context: { agentType?: string; runId?: string } = {};
  private minLevel: LogLevel = "debug";

  constructor(minLevel?: LogLevel) {
    if (minLevel) this.minLevel = minLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ["debug", "info", "warn", "error"];
    return levels.indexOf(level) >= levels.indexOf(this.minLevel);
  }

  private log(
    level: LogLevel,
    message: string,
    data?: Record<string, unknown>
  ): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      agentType: this.context.agentType,
      runId: this.context.runId,
      message,
      data,
    };

    this.logs.push(entry);

    // Console output
    const prefix = this.context.agentType
      ? `[${this.context.agentType}${this.context.runId ? `:${this.context.runId.substring(0, 8)}` : ""}]`
      : "[agent]";

    const formattedData = data ? ` ${JSON.stringify(data)}` : "";

    switch (level) {
      case "debug":
        console.debug(`${prefix} ${message}${formattedData}`);
        break;
      case "info":
        console.info(`${prefix} ${message}${formattedData}`);
        break;
      case "warn":
        console.warn(`${prefix} ${message}${formattedData}`);
        break;
      case "error":
        console.error(`${prefix} ${message}${formattedData}`);
        break;
    }
  }

  debug(message: string, data?: Record<string, unknown>): void {
    this.log("debug", message, data);
  }

  info(message: string, data?: Record<string, unknown>): void {
    this.log("info", message, data);
  }

  warn(message: string, data?: Record<string, unknown>): void {
    this.log("warn", message, data);
  }

  error(message: string, data?: Record<string, unknown>): void {
    this.log("error", message, data);
  }

  setContext(context: { agentType?: string; runId?: string }): void {
    this.context = { ...this.context, ...context };
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  clearLogs(): void {
    this.logs = [];
  }
}

// Global logger instance
export const logger = new AgentLogger(
  (process.env.LOG_LEVEL as LogLevel) || "info"
);

// Factory function for creating scoped loggers
export function createLogger(context?: {
  agentType?: string;
  runId?: string;
}): Logger {
  const scopedLogger = new AgentLogger();
  if (context) scopedLogger.setContext(context);
  return scopedLogger;
}
