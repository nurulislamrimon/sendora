import { Sendora } from './src/index.js';

const mail = new Sendora({
  provider: 'smtp',
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },
  from: process.env.MAIL_FROM || 'noreply@example.com',
  templates: {
    dir: './templates',
    layouts: {
      dir: './templates/layouts',
      default: 'layout',
    },
    partials: {
      dir: './templates/partials',
    },
    defaultData: {
      company: 'Acme Inc',
      year: new Date().getFullYear(),
    },
  },
  queue: {
    enabled: true,
    concurrency: 5,
    delay: 1000,
  },
  logger: {
    enabled: true,
    level: 'debug',
    prettyPrint: true,
  },
});

await mail.initialize();

await mail.send({
  to: 'user@example.com',
  subject: 'Welcome to Acme!',
  template: 'welcome',
  data: {
    name: 'John Doe',
    email: 'john@example.com',
    accountId: '12345',
    actionUrl: 'https://example.com/activate',
    helpUrl: 'https://example.com/help',
    unsubscribeUrl: 'https://example.com/unsubscribe',
    privacyUrl: 'https://example.com/privacy',
  },
});

console.log('Email sent successfully!');
console.log('Queue size:', mail.getQueueSize());

await mail.close();
