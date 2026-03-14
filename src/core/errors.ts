export class SendoraError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SendoraError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class TemplateNotFoundError extends SendoraError {
  constructor(templateName: string, searchPath?: string) {
    const message = searchPath
      ? `Template "${templateName}" not found in ${searchPath}`
      : `Template "${templateName}" not found`;
    super(message);
    this.name = 'TemplateNotFoundError';
  }
}

export class ProviderError extends SendoraError {
  constructor(message: string, public readonly provider?: string) {
    super(message);
    this.name = 'ProviderError';
  }
}

export class ConfigurationError extends SendoraError {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

export class ValidationError extends SendoraError {
  constructor(message: string, public readonly errors?: string[]) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class QueueError extends SendoraError {
  constructor(message: string) {
    super(message);
    this.name = 'QueueError';
  }
}
