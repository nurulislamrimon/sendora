export { Mailzio } from './core/Mailzio.js';

export type {
  MailzioConfig,
  ProviderType,
  SMTPConfig,
  SendGridConfig,
  ResendConfig,
  MailgunConfig,
  ProviderConfig,
  EmailAddress,
  EmailAttachment,
  SendEmailOptions,
  SendEmailResponse,
  QueueOptions,
  TemplateOptions,
  LoggerOptions,
  EmailProvider,
  ProviderFactory,
} from './core/types.js';

export {
  MailzioError,
  TemplateNotFoundError,
  ProviderError,
  ConfigurationError,
  ValidationError,
  QueueError,
} from './core/errors.js';

export { createLogger, type Logger } from './utils/logger.js';
export { validateConfig, MailzioConfigSchema } from './utils/env.js';

export { SMTPProvider, createSMTPProvider } from './providers/smtpProvider.js';
export { TemplateEngine, createTemplateEngine } from './templates/templateEngine.js';
export { QueueManager, createQueueManager } from './queue/queueManager.js';
