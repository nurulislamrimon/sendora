import type { SendEmailOptions, SendEmailResponse } from '../core/types.js';
import { QueueError } from '../core/errors.js';
import type { Logger } from '../utils/logger.js';

export interface QueueItem<T = Record<string, unknown>> {
  id: string;
  options: SendEmailOptions<T>;
  retries: number;
  createdAt: Date;
  lastAttemptAt?: Date;
}

export interface QueueOptions {
  concurrency?: number;
  delay?: number;
  maxRetries?: number;
}

export interface QueueProcessor<T = Record<string, unknown>> {
  (options: SendEmailOptions<T>): Promise<SendEmailResponse>;
}

export class QueueManager<T = Record<string, unknown>> {
  private queue: QueueItem<T>[] = [];
  private processing = false;
  private concurrency: number;
  private delay: number;
  private maxRetries: number;
  private processor?: QueueProcessor<T>;
  private logger: Logger;
  private processingInterval?: NodeJS.Timeout;

  constructor(options?: QueueOptions) {
    this.concurrency = options?.concurrency || 5;
    this.delay = options?.delay || 1000;
    this.maxRetries = options?.maxRetries || 3;
    this.logger = nullLogger;
  }

  setLogger(logger: Logger): void {
    this.logger = logger;
  }

  setProcessor(processor: QueueProcessor<T>): void {
    this.processor = processor;
  }

  enqueue(options: SendEmailOptions<T>): string {
    const id = this.generateId();
    const item: QueueItem<T> = {
      id,
      options,
      retries: 0,
      createdAt: new Date(),
    };

    this.queue.push(item);
    this.logger.info({ id, queueSize: this.queue.length }, 'Email queued');

    if (!this.processing) {
      this.startProcessing();
    }

    return id;
  }

  async enqueueAsync(options: SendEmailOptions<T>): Promise<string> {
    return this.enqueue(options);
  }

  private async processItem(item: QueueItem<T>): Promise<void> {
    if (!this.processor) {
      throw new QueueError('No processor configured');
    }

    item.lastAttemptAt = new Date();

    try {
      const result = await this.processor(item.options);
      this.logger.info(
        { id: item.id, messageId: result.messageId },
        'Queued email sent successfully'
      );
      this.removeFromQueue(item.id);
    } catch (error) {
      item.retries++;
      const message = error instanceof Error ? error.message : 'Unknown error';

      if (item.retries >= this.maxRetries) {
        this.logger.error(
          { id: item.id, retries: item.retries, error: message },
          'Queued email failed after max retries'
        );
        this.removeFromQueue(item.id);
      } else {
        this.logger.warn(
          { id: item.id, retries: item.retries, error: message },
          'Queued email failed, will retry'
        );
      }
    }
  }

  private async processQueue(): Promise<void> {
    const itemsToProcess = this.queue.slice(0, this.concurrency);
    await Promise.all(itemsToProcess.map((item) => this.processItem(item)));

    if (this.queue.length > 0) {
      await this.sleep(this.delay);
      this.processQueue();
    } else {
      this.processing = false;
      this.logger.debug('Queue processing complete');
    }
  }

  startProcessing(): void {
    if (this.processing) return;
    this.processing = true;
    this.processQueue();
    this.logger.debug({ concurrency: this.concurrency }, 'Queue processing started');
  }

  stopProcessing(): void {
    this.processing = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = undefined;
    }
    this.logger.debug('Queue processing stopped');
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  clearQueue(): void {
    this.queue = [];
    this.logger.debug('Queue cleared');
  }

  private removeFromQueue(id: string): void {
    const index = this.queue.findIndex((item) => item.id === id);
    if (index !== -1) {
      this.queue.splice(index, 1);
    }
  }

  private generateId(): string {
    return `mail_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

const nullLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  trace: () => {},
  fatal: () => {},
  silent: () => {},
  level: 'silent',
} as unknown as Logger;

export function createQueueManager<T = Record<string, unknown>>(
  options?: QueueOptions
): QueueManager<T> {
  return new QueueManager<T>(options);
}
