import type { Logger } from 'pino';
import type { Transporter } from 'nodemailer';

export type ProviderType = 'smtp' | 'sendgrid' | 'resend' | 'mailgun';

export interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export interface SendGridConfig {
  apiKey: string;
}

export interface ResendConfig {
  apiKey: string;
}

export interface MailgunConfig {
  apiKey: string;
  domain: string;
}

export type ProviderConfig = 
  | { type: 'smtp'; config: SMTPConfig }
  | { type: 'sendgrid'; config: SendGridConfig }
  | { type: 'resend'; config: ResendConfig }
  | { type: 'mailgun'; config: MailgunConfig };

export interface EmailAttachment {
  filename?: string;
  content?: string | Buffer;
  path?: string;
  contentType?: string;
  cid?: string;
}

export interface EmailAddress {
  name?: string;
  address: string;
}

export interface SendEmailOptions<T = Record<string, unknown>> {
  from?: string | EmailAddress;
  to: string | EmailAddress | Array<string | EmailAddress>;
  cc?: string | EmailAddress | Array<string | EmailAddress>;
  bcc?: string | EmailAddress | Array<string | EmailAddress>;
  subject?: string;
  text?: string;
  html?: string;
  template?: string;
  data?: T;
  attachments?: EmailAttachment[];
  replyTo?: string | EmailAddress;
  headers?: Record<string, string>;
}

export interface SendEmailResponse {
  messageId: string;
  accepted: string[];
  rejected: string[];
  pending: string[];
}

export interface QueueOptions {
  enabled: boolean;
  concurrency?: number;
  delay?: number;
}

export interface TemplateOptions {
  dir?: string;
  ext?: string;
  layouts?: {
    dir?: string;
    default?: string;
  };
  partials?: {
    dir?: string;
    options?: {
      encoding?: string;
    };
  };
  defaultData?: Record<string, unknown>;
  helpers?: Record<string, Handlebars.HelperDelegate>;
}

export interface LoggerOptions {
  enabled?: boolean;
  level?: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  prettyPrint?: boolean;
}

export interface MailzioConfig {
  provider: ProviderType;
  smtp?: SMTPConfig;
  sendgrid?: SendGridConfig;
  resend?: ResendConfig;
  mailgun?: MailgunConfig;
  from?: string | EmailAddress;
  templates?: TemplateOptions;
  queue?: QueueOptions | boolean;
  logger?: LoggerOptions;
  defaultHeaders?: Record<string, string>;
}

export interface EmailProvider {
  send(options: SendEmailOptions): Promise<SendEmailResponse>;
  close(): Promise<void>;
}

export interface ProviderFactory {
  create(config: ProviderConfig, options?: { logger?: Logger }): EmailProvider;
}

export type AsyncResult<T> = Promise<{
  success: boolean;
  data?: T;
  error?: Error;
}>;
