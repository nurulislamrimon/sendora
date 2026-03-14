import { describe, it, expect } from 'vitest';
import {
  SendoraError,
  TemplateNotFoundError,
  ProviderError,
  ConfigurationError,
  ValidationError,
  QueueError,
} from '../src/core/errors.js';

describe('Errors', () => {
  it('SendoraError should have correct name and message', () => {
    const error = new SendoraError('Test error');
    expect(error.name).toBe('SendoraError');
    expect(error.message).toBe('Test error');
  });

  it('TemplateNotFoundError should include template name', () => {
    const error = new TemplateNotFoundError('welcome');
    expect(error.name).toBe('TemplateNotFoundError');
    expect(error.message).toContain('welcome');
  });

  it('TemplateNotFoundError should include search path', () => {
    const error = new TemplateNotFoundError('welcome', './templates');
    expect(error.message).toContain('./templates');
  });

  it('ProviderError should include provider name', () => {
    const error = new ProviderError('Failed to send', 'smtp');
    expect(error.name).toBe('ProviderError');
    expect(error.provider).toBe('smtp');
  });

  it('ConfigurationError should have correct name', () => {
    const error = new ConfigurationError('Invalid config');
    expect(error.name).toBe('ConfigurationError');
  });

  it('ValidationError should include validation errors', () => {
    const errors = ['Field is required', 'Invalid format'];
    const error = new ValidationError('Validation failed', errors);
    expect(error.name).toBe('ValidationError');
    expect(error.errors).toEqual(errors);
  });

  it('QueueError should have correct name', () => {
    const error = new QueueError('Queue processing failed');
    expect(error.name).toBe('QueueError');
  });

  it('errors should be instanceof Error', () => {
    const errors = [
      new SendoraError('test'),
      new TemplateNotFoundError('test'),
      new ProviderError('test'),
      new ConfigurationError('test'),
      new ValidationError('test'),
      new QueueError('test'),
    ];

    errors.forEach((error) => {
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(SendoraError);
    });
  });
});
