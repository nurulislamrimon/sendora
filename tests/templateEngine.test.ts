import { describe, it, expect, beforeEach } from 'vitest';
import path from 'path';
import { TemplateEngine } from '../src/templates/templateEngine.js';

describe('TemplateEngine', () => {
  let engine: TemplateEngine;

  beforeEach(() => {
    engine = new TemplateEngine({
      dir: path.resolve('./tests/fixtures/templates'),
      ext: '.hbs',
      layouts: {
        dir: path.resolve('./tests/fixtures/templates'),
        default: 'layout',
      },
      cache: false,
    });
  });

  it('should render a template with data', async () => {
    await engine.initialize();
    
    const result = await engine.render('welcome', {
      name: 'John',
      email: 'john@example.com',
      company: 'Acme',
      accountId: '12345',
      actionUrl: 'https://example.com/activate',
      helpUrl: 'https://example.com/help',
      unsubscribeUrl: 'https://example.com/unsubscribe',
      privacyUrl: 'https://example.com/privacy',
      year: 2024,
    });

    expect(result).toContain('Hello John!');
    expect(result).toContain('<strong>Acme</strong>');
  });

  it('should throw TemplateNotFoundError for missing template', async () => {
    await engine.initialize();
    
    await expect(engine.render('nonexistent')).rejects.toThrow('Template "nonexistent" not found');
  });

  it('should render text template', async () => {
    await engine.initialize();
    
    const result = await engine.renderText('welcome', {
      name: 'John',
      company: 'Acme',
      email: 'john@example.com',
      accountId: '12345',
      actionUrl: 'https://example.com/activate',
      helpUrl: 'https://example.com/help',
      unsubscribeUrl: 'https://example.com/unsubscribe',
      privacyUrl: 'https://example.com/privacy',
      year: 2024,
    });

    expect(result).toContain('Hello John!');
    expect(result).toContain('Welcome to Acme');
  });

  it('should use default data', async () => {
    const customEngine = new TemplateEngine({
      dir: path.resolve('./tests/fixtures/templates'),
      ext: '.hbs',
      defaultData: {
        company: 'Default Corp',
        year: 2024,
      },
      cache: false,
    });

    await customEngine.initialize();

    const result = await customEngine.render('welcome', {
      name: 'Test',
      email: 'test@example.com',
      accountId: '123',
      actionUrl: 'https://example.com',
      helpUrl: 'https://example.com',
      unsubscribeUrl: 'https://example.com',
      privacyUrl: 'https://example.com',
    });

    expect(result).toContain('Default Corp');
  });
});
