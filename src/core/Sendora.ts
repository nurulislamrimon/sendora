import type {
  SendoraConfig,
  SendEmailOptions,
  SendEmailResponse,
  EmailProvider,
  QueueOptions,
} from './types.js';
import type { QueueItem } from '../queue/queueManager.js';
import { validateConfig } from '../utils/env.js';
import { createLogger, type Logger } from '../utils/logger.js';
import { SMTPProvider } from '../providers/smtpProvider.js';
import { TemplateEngine } from '../templates/templateEngine.js';
import { QueueManager } from '../queue/queueManager.js';
import { ConfigurationError } from './errors.js';

export class Sendora {
  private provider: EmailProvider;
  private logger: Logger;
  private templateEngine?: TemplateEngine;
  private queueManager?: QueueManager<Record<string, unknown>>;
  private defaultFrom?: string;
  private defaultHeaders: Record<string, string>;

  constructor(config: SendoraConfig) {
    const validatedConfig = validateConfig(config);

    this.logger = createLogger(validatedConfig.logger);
    this.defaultFrom = typeof validatedConfig.from === 'string' 
      ? validatedConfig.from 
      : validatedConfig.from?.address;
    this.defaultHeaders = validatedConfig.defaultHeaders || {};

    this.provider = this.createProvider(validatedConfig);

    if (validatedConfig.templates) {
      this.templateEngine = new TemplateEngine({
        ...validatedConfig.templates,
        logger: this.logger,
      });
    }

    const queueEnabled = validatedConfig.queue === true || 
      (typeof validatedConfig.queue === 'object' && validatedConfig.queue.enabled);

    if (queueEnabled) {
      const queueConfig = typeof validatedConfig.queue === 'object' 
        ? validatedConfig.queue 
        : { enabled: true };
      
      this.queueManager = new QueueManager({
        concurrency: 'concurrency' in queueConfig ? queueConfig.concurrency : undefined,
        delay: 'delay' in queueConfig ? queueConfig.delay : undefined,
        maxRetries: 3,
      });
      this.queueManager.setLogger(this.logger);
      this.queueManager.setProcessor(this.send.bind(this));
    }
  }

  async initialize(): Promise<void> {
    if (this.templateEngine) {
      await this.templateEngine.initialize();
    }
    this.logger.info('Sendora initialized');
  }

  private createProvider(config: SendoraConfig): EmailProvider {
    switch (config.provider) {
      case 'smtp':
        if (!config.smtp) {
          throw new ConfigurationError('SMTP configuration is required');
        }
        return new SMTPProvider(config.smtp, {
          defaultFrom: this.defaultFrom,
          logger: this.logger,
        });

      default:
        throw new ConfigurationError(`Unsupported provider: ${config.provider}`);
    }
  }

  async send<T extends Record<string, unknown> = Record<string, unknown>>(
    options: SendEmailOptions<T>
  ): Promise<SendEmailResponse> {
    const mergedOptions = await this.prepareOptions(options);

    if (this.queueManager) {
      const queueId = this.queueManager.enqueue(mergedOptions as SendEmailOptions<Record<string, unknown>>);
      this.logger.info({ queueId }, 'Email added to queue');
      const toAddresses = Array.isArray(options.to) 
        ? options.to.map(t => typeof t === 'string' ? t : t.address)
        : [typeof options.to === 'string' ? options.to : options.to.address];
      return {
        messageId: queueId,
        accepted: [],
        rejected: [],
        pending: toAddresses,
      };
    }

    return this.provider.send(mergedOptions as SendEmailOptions<Record<string, unknown>>);
  }

  private async prepareOptions<T extends Record<string, unknown>>(
    options: SendEmailOptions<T>
  ): Promise<SendEmailOptions<Record<string, unknown>>> {
    const mergedHeaders = { ...this.defaultHeaders, ...options.headers };

    if (options.template && this.templateEngine) {
      const [html, text] = await Promise.all([
        this.templateEngine.render(options.template, options.data),
        this.templateEngine.renderText(options.template, options.data),
      ]);

      return {
        ...options,
        html,
        text: text || undefined,
        headers: mergedHeaders,
      };
    }

    return {
      ...options,
      headers: mergedHeaders,
    };
  }

  async sendBulk<T extends Record<string, unknown> = Record<string, unknown>>(
    emails: Array<SendEmailOptions<T>>
  ): Promise<SendEmailResponse[]> {
    const results = await Promise.allSettled(emails.map((opts) => this.send(opts)));
    
    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      }
      return {
        messageId: `failed_${index}`,
        accepted: [],
        rejected: [],
        pending: [],
      };
    });
  }

  async close(): Promise<void> {
    await this.provider.close();
    if (this.queueManager) {
      this.queueManager.stopProcessing();
    }
    this.logger.info('Sendora closed');
  }

  getQueueSize(): number {
    if (!this.queueManager) {
      return 0;
    }
    return this.queueManager.getQueueSize();
  }

  clearQueue(): void {
    if (this.queueManager) {
      this.queueManager.clearQueue();
    }
  }

  getLogger(): Logger {
    return this.logger;
  }
}

export { SendoraConfig, SendEmailOptions, SendEmailResponse } from './types.js';
export { SendoraError, TemplateNotFoundError, ProviderError, ConfigurationError } from './errors.js';
