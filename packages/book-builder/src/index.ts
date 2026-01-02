/**
 * Book Builder Package
 *
 * Provides the core pipeline for building EPUBs from Are.na channels
 * using pluggable templates.
 */

export { buildWithTemplate } from "./pipeline.ts";
export { assembleEpub } from "./assemble.ts";
export type { AssembleOptions } from "./assemble.ts";

// Re-export template core types for convenience
export type {
  Template,
  TemplateContext,
  BaseBuildOptions,
  BuildResult,
  RenderedPage,
  BookContent,
  BookSection,
} from "@arena-epub/template-core";
