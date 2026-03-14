import pino, { type Logger as PinoLogger, type LoggerOptions } from 'pino';
import type { LoggerOptions as MailzioLoggerOptions } from '../core/types.js';

export interface Logger extends PinoLogger {}

export function createLogger(options?: MailzioLoggerOptions): Logger {
  if (options?.enabled === false) {
    return pino({ enabled: false });
  }

  const loggerOptions: LoggerOptions = {
    level: options?.level || 'info',
  };

  if (options?.prettyPrint) {
    loggerOptions.transport = {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    };
  }

  return pino(loggerOptions);
}

export const defaultLogger = createLogger({ enabled: false });
