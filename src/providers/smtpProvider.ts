import nodemailer, { type Transporter, type SentMessageInfo } from 'nodemailer';
import type {
  EmailProvider,
  SendEmailOptions,
  SendEmailResponse,
  SMTPConfig,
} from '../core/types.js';
import { ProviderError } from '../core/errors.js';
import type { Logger } from '../utils/logger.js';

export interface SMTPProviderOptions {
  defaultFrom?: string;
  logger?: Logger;
}

export class SMTPProvider implements EmailProvider {
  private transporter: Transporter;
  private logger: Logger;
  private defaultFrom?: string;

  constructor(config: SMTPConfig, options?: SMTPProviderOptions) {
    this.logger = options?.logger || nullLogger;
    this.defaultFrom = options?.defaultFrom;

    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth,
      connectionTimeout: 10000,
      socketTimeout: 10000,
    });

    this.logger.debug({ host: config.host, port: config.port }, 'SMTP provider initialized');
  }

  async send(options: SendEmailOptions): Promise<SendEmailResponse> {
    try {
      const from = options.from || this.defaultFrom;
      
      if (!from) {
        throw new ProviderError('No "from" address specified');
      }

      const mailOptions = {
        from: normalizeAddress(from),
        to: normalizeAddresses(options.to),
        cc: normalizeAddresses(options.cc),
        bcc: normalizeAddresses(options.bcc),
        subject: options.subject || '',
        text: options.text,
        html: options.html,
        attachments: options.attachments,
        replyTo: options.replyTo ? normalizeAddress(options.replyTo) : undefined,
        headers: options.headers,
      };

      this.logger.info(
        { to: mailOptions.to, subject: mailOptions.subject },
        'Sending email'
      );

      const info: SentMessageInfo = await this.transporter.sendMail(mailOptions);

      const response: SendEmailResponse = {
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected,
        pending: info.pending,
      };

      this.logger.info(
        { messageId: response.messageId, accepted: response.accepted.length },
        'Email sent successfully'
      );

      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error({ error: message }, 'Failed to send email');
      throw new ProviderError(`Failed to send email: ${message}`, 'smtp');
    }
  }

  async close(): Promise<void> {
    try {
      await this.transporter.close();
      this.logger.debug('SMTP connection closed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error({ error: message }, 'Error closing SMTP connection');
    }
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

function normalizeAddress(address: string | { name?: string; address: string }): string {
  if (typeof address === 'string') {
    return address;
  }
  return address.name ? `"${address.name}" <${address.address}>` : address.address;
}

function normalizeAddresses(
  addresses: string | { name?: string; address: string } | Array<string | { name?: string; address: string }> | undefined
): string | undefined {
  if (!addresses) return undefined;
  
  if (typeof addresses === 'string') {
    return addresses;
  }

  if (Array.isArray(addresses)) {
    return addresses.map(normalizeAddress).join(', ');
  }

  return normalizeAddress(addresses);
}

export function createSMTPProvider(
  config: SMTPConfig,
  options?: SMTPProviderOptions
): EmailProvider {
  return new SMTPProvider(config, options);
}
