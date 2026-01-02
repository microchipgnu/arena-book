/**
 * Template Core Types
 *
 * Defines the interface that all book templates must implement.
 * Templates control how Are.na blocks are composed into book structure
 * and rendered to XHTML.
 */

import type { BlockModel, ChannelRef, AssetModel } from "@arena-epub/shared";

/**
 * A rendered page ready for EPUB assembly
 */
export type RenderedPage = {
  /** Unique identifier for the page */
  id: string;
  /** Page title (used in navigation) */
  title: string;
  /** XHTML body content (not the full document) */
  xhtml: string;
  /** Order in the book spine */
  order: number;
};

/**
 * Book content structure produced by template composition
 * This is an intermediate representation between raw blocks and rendered pages
 */
export type BookContent = {
  /** Book title */
  title: string;
  /** Optional subtitle */
  subtitle?: string;
  /** Author names */
  authors: string[];
  /** Language code */
  language: string;
  /** Template-specific content structure */
  sections: BookSection[];
  /** Optional colophon/credits content */
  colophon?: string;
};

/**
 * A section within the book
 */
export type BookSection = {
  /** Section identifier */
  id: string;
  /** Section title */
  title: string;
  /** Source channel reference */
  channel?: ChannelRef;
  /** Blocks belonging to this section */
  blocks: BlockModel[];
  /** Template-specific metadata */
  metadata?: Record<string, unknown>;
};

/**
 * Common build options shared across all templates
 */
export type BaseBuildOptions = {
  /** Book title */
  title: string;
  /** Optional subtitle */
  subtitle?: string;
  /** Are.na channel slugs to include */
  channels: string[];
  /** Output directory */
  outDir: string;
  /** Language code (default: "en") */
  language?: string;
  /** Disable caching */
  noCache?: boolean;
  /** Cache directory path */
  cacheDir?: string;
};

/**
 * Result of a successful build
 */
export type BuildResult = {
  /** Path to the generated EPUB file */
  epubPath: string;
  /** Number of pages in the book */
  pageCount: number;
  /** Number of assets included */
  assetCount: number;
  /** Build duration in milliseconds */
  durationMs: number;
};

/**
 * Context provided to template methods during composition and rendering
 */
export type TemplateContext = {
  /** All blocks grouped by channel */
  blocksByChannel: Map<ChannelRef, BlockModel[]>;
  /** Downloaded assets */
  assets: AssetModel[];
  /** URL to local asset path mapping */
  assetUrlMap: Map<string, string>;
  /** Build options */
  options: BaseBuildOptions;
};

/**
 * The Template interface that all templates must implement
 *
 * Templates are responsible for:
 * 1. Composing raw blocks into a book structure
 * 2. Rendering the structure to XHTML pages
 * 3. Providing CSS styles
 */
export type Template<TOptions extends BaseBuildOptions = BaseBuildOptions> = {
  /** Unique template identifier */
  name: string;

  /** Human-readable description */
  description: string;

  /**
   * Compose blocks into book content structure
   * This is where templates define their unique organization logic
   */
  compose(context: TemplateContext, options: TOptions): BookContent;

  /**
   * Render book content to XHTML pages
   * Called after composition, converts structure to renderable pages
   */
  render(content: BookContent, context: TemplateContext, options: TOptions): RenderedPage[];

  /**
   * Generate CSS styles for the book
   */
  getStyles(options: TOptions): string;

  /**
   * Optional: Generate a title page
   * If not provided, a default title page will be created
   */
  renderTitlePage?(content: BookContent, options: TOptions): RenderedPage;

  /**
   * Optional: Validate template-specific options
   * Return validation errors or empty array if valid
   */
  validateOptions?(options: TOptions): string[];
};

/**
 * Template registry for dynamic template loading
 */
export type TemplateRegistry = {
  /** Get a template by name */
  get(name: string): Template | undefined;

  /** Register a template */
  register(template: Template): void;

  /** List all registered template names */
  list(): string[];
};

/**
 * Create a simple template registry
 */
export function createTemplateRegistry(): TemplateRegistry {
  const templates = new Map<string, Template>();

  return {
    get(name: string) {
      return templates.get(name);
    },
    register(template: Template) {
      templates.set(template.name, template);
    },
    list() {
      return Array.from(templates.keys());
    },
  };
}

