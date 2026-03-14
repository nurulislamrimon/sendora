import Handlebars from 'handlebars';
import fs from 'fs/promises';
import path from 'path';
import type { TemplateOptions } from '../core/types.js';
import { TemplateNotFoundError } from '../core/errors.js';
import type { Logger } from '../utils/logger.js';

export interface TemplateEngineOptions {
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
  logger?: Logger;
  cache?: boolean;
}

export class TemplateEngine {
  private dir: string;
  private ext: string;
  private layoutsDir?: string;
  private defaultLayout?: string;
  private partialsDir?: string;
  private defaultData: Record<string, unknown>;
  private cache: Map<string, HandlebarsTemplateDelegate> = new Map();
  private compiledTemplates: Map<string, HandlebarsTemplateDelegate> = new Map();
  private logger: Logger;
  private enableCache: boolean;

  constructor(options?: TemplateEngineOptions) {
    this.dir = options?.dir || './templates';
    this.ext = options?.ext || '.hbs';
    this.layoutsDir = options?.layouts?.dir;
    this.defaultLayout = options?.layouts?.default;
    this.partialsDir = options?.partials?.dir;
    this.defaultData = options?.defaultData || {};
    this.logger = options?.logger || nullLogger;
    this.enableCache = options?.cache ?? true;

    if (options?.helpers) {
      this.registerHelpers(options.helpers);
    }
  }

  async initialize(): Promise<void> {
    await this.loadPartials();
    this.logger.debug({ dir: this.dir }, 'Template engine initialized');
  }

  private async loadPartials(): Promise<void> {
    if (!this.partialsDir) return;

    try {
      const partialsPath = path.resolve(this.partialsDir);
      const files = await fs.readdir(partialsPath);

      for (const file of files) {
        if (file.endsWith(this.ext)) {
          const name = path.basename(file, this.ext);
          const content = await fs.readFile(path.join(partialsPath, file), 'utf-8');
          Handlebars.registerPartial(name, content);
        }
      }

      this.logger.debug({ count: files.length }, 'Partials loaded');
    } catch (error) {
      this.logger.warn({ error }, 'Failed to load partials');
    }
  }

  registerHelpers(helpers: Record<string, Handlebars.HelperDelegate>): void {
    for (const [name, fn] of Object.entries(helpers)) {
      Handlebars.registerHelper(name, fn);
    }
    this.logger.debug({ helpers: Object.keys(helpers) }, 'Helpers registered');
  }

  async render<T = Record<string, unknown>>(
    templateName: string,
    data?: T
  ): Promise<string> {
    const template = await this.getTemplate(templateName);
    const mergedData = { ...this.defaultData, ...data };
    return template(mergedData);
  }

  private async getTemplate(templateName: string): Promise<HandlebarsTemplateDelegate> {
    const cacheKey = templateName;

    if (this.enableCache && this.compiledTemplates.has(cacheKey)) {
      return this.compiledTemplates.get(cacheKey)!;
    }

    const templatePath = path.resolve(this.dir, `${templateName}${this.ext}`);

    try {
      const content = await fs.readFile(templatePath, 'utf-8');
      let compiled: HandlebarsTemplateDelegate;

      if (this.defaultLayout || this.layoutsDir) {
        compiled = await this.compileWithLayout(content, templateName);
      } else {
        compiled = Handlebars.compile(content);
      }

      if (this.enableCache) {
        this.compiledTemplates.set(cacheKey, compiled);
      }

      return compiled;
    } catch (error) {
      throw new TemplateNotFoundError(templateName, this.dir);
    }
  }

  private async compileWithLayout(
    content: string,
    templateName: string
  ): Promise<HandlebarsTemplateDelegate> {
    const template = Handlebars.compile(content);
    const layoutName = this.defaultLayout || 'layout';
    const layoutPath = path.resolve(this.layoutsDir || this.dir, `${layoutName}${this.ext}`);

    try {
      const layoutContent = await fs.readFile(layoutPath, 'utf-8');
      const layoutTemplate = Handlebars.compile(layoutContent);

      return (data) => {
        const body = template(data);
        return layoutTemplate({ ...data, body });
      };
    } catch {
      return template;
    }
  }

  async renderText<T = Record<string, unknown>>(
    templateName: string,
    data?: T
  ): Promise<string> {
    const textTemplateName = `${templateName}-text`;
    try {
      return await this.render(textTemplateName, data);
    } catch {
      return '';
    }
  }

  clearCache(): void {
    this.compiledTemplates.clear();
    this.logger.debug('Template cache cleared');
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

export function createTemplateEngine(options?: TemplateEngineOptions): TemplateEngine {
  return new TemplateEngine(options);
}
