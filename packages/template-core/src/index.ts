/**
 * Template Core Package
 *
 * Provides the interface and types for creating book templates.
 */

export type {
  Template,
  TemplateContext,
  TemplateRegistry,
  BookContent,
  BookSection,
  RenderedPage,
  BaseBuildOptions,
  BuildResult,
} from "./types.ts";

export { createTemplateRegistry } from "./types.ts";

