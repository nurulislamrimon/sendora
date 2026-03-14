import { z } from 'zod';
import type { MailzioConfig, SMTPConfig } from '../core/types.js';
import { ConfigurationError } from '../core/errors.js';

const SMTPConfigSchema: z.ZodType<SMTPConfig> = z.object({
  host: z.string().min(1, 'SMTP host is required'),
  port: z.number().min(1).max(65535, 'Port must be between 1 and 65535'),
  secure: z.boolean(),
  auth: z.object({
    user: z.string().min(1, 'SMTP auth user is required'),
    pass: z.string().min(1, 'SMTP auth pass is required'),
  }),
});

export const MailzioConfigSchema: z.ZodType<MailzioConfig> = z
  .object({
    provider: z.enum(['smtp', 'sendgrid', 'resend', 'mailgun']),
    smtp: SMTPConfigSchema.optional(),
    from: z
      .union([
        z.string(),
        z.object({
          name: z.string().optional(),
          address: z.string().email(),
        }),
      ])
      .optional(),
    templates: z
      .object({
        dir: z.string().optional(),
        ext: z.string().optional(),
        layouts: z
          .object({
            dir: z.string().optional(),
            default: z.string().optional(),
          })
          .optional(),
        partials: z
          .object({
            dir: z.string().optional(),
            options: z
              .object({
                encoding: z.string().optional(),
              })
              .optional(),
          })
          .optional(),
        defaultData: z.record(z.unknown()).optional(),
        helpers: z.record(z.any()).optional(),
      })
      .optional(),
    queue: z
      .union([
        z.boolean(),
        z.object({
          enabled: z.boolean(),
          concurrency: z.number().min(1).max(100).optional(),
          delay: z.number().min(0).optional(),
        }),
      ])
      .optional(),
    logger: z
      .object({
        enabled: z.boolean().optional(),
        level: z
          .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
          .optional(),
        prettyPrint: z.boolean().optional(),
      })
      .optional(),
    defaultHeaders: z.record(z.string()).optional(),
  })
  .refine(
    (data) => {
      if (data.provider === 'smtp' && !data.smtp) {
        return false;
      }
      return true;
    },
    { message: 'SMTP configuration is required when provider is smtp' }
  );

export function validateConfig(config: unknown): MailzioConfig {
  try {
    return MailzioConfigSchema.parse(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
      throw new ConfigurationError(`Invalid configuration:\n${errors.join('\n')}`);
    }
    throw new ConfigurationError('Invalid configuration');
  }
}
