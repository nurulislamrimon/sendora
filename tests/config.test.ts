import { describe, it, expect } from 'vitest';
import { validateConfig } from '../src/utils/env.js';

describe('Config Validation', () => {
  it('should validate valid SMTP config', () => {
    const config = {
      provider: 'smtp' as const,
      smtp: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'test@gmail.com',
          pass: 'password123',
        },
      },
    };

    const result = validateConfig(config);
    expect(result.provider).toBe('smtp');
    expect(result.smtp?.host).toBe('smtp.gmail.com');
  });

  it('should throw on missing SMTP config', () => {
    const config = {
      provider: 'smtp' as const,
    };

    expect(() => validateConfig(config)).toThrow('SMTP configuration is required');
  });

  it('should throw on invalid port', () => {
    const config = {
      provider: 'smtp' as const,
      smtp: {
        host: 'smtp.gmail.com',
        port: 70000,
        secure: false,
        auth: {
          user: 'test@gmail.com',
          pass: 'password123',
        },
      },
    };

    expect(() => validateConfig(config)).toThrow('Port must be between 1 and 65535');
  });

  it('should validate from option', () => {
    const config = {
      provider: 'smtp' as const,
      smtp: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'test@gmail.com',
          pass: 'password123',
        },
      },
      from: 'Sender Name <sender@example.com>',
    };

    const result = validateConfig(config);
    expect(result.from).toBe('Sender Name <sender@example.com>');
  });

  it('should validate queue options', () => {
    const config = {
      provider: 'smtp' as const,
      smtp: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'test@gmail.com',
          pass: 'password123',
        },
      },
      queue: {
        enabled: true,
        concurrency: 10,
        delay: 2000,
      },
    };

    const result = validateConfig(config);
    expect(result.queue).toEqual({
      enabled: true,
      concurrency: 10,
      delay: 2000,
    });
  });

  it('should validate logger options', () => {
    const config = {
      provider: 'smtp' as const,
      smtp: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'test@gmail.com',
          pass: 'password123',
        },
      },
      logger: {
        enabled: true,
        level: 'debug',
        prettyPrint: true,
      },
    };

    const result = validateConfig(config);
    expect(result.logger?.level).toBe('debug');
  });

  it('should throw on empty host', () => {
    const config = {
      provider: 'smtp' as const,
      smtp: {
        host: '',
        port: 587,
        secure: false,
        auth: {
          user: 'test@gmail.com',
          pass: 'password123',
        },
      },
    };

    expect(() => validateConfig(config)).toThrow('SMTP host is required');
  });
});
