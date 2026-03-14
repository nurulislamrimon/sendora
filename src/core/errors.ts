export class MailzioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MailzioError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class TemplateNotFoundError extends MailzioError {
  constructor(templateName: string, searchPath?: string) {
    const message = searchPath
      ? `Template "${templateName}" not found in ${searchPath}`
      : `Template "${templateName}" not found`;
    super(message);
    this.name = 'TemplateNotFoundError';
  }
}

export class ProviderError extends MailzioError {
  constructor(message: string, public readonly provider?: string) {
    super(message);
    this.name = 'ProviderError';
  }
}

export class ConfigurationError extends MailzioError {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

export class ValidationError extends MailzioError {
  constructor(message: string, public readonly errors?: string[]) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class QueueError extends MailzioError {
  constructor(message: string) {
    super(message);
    this.name = 'QueueError';
  }
}
