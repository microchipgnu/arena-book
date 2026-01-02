/**
 * Digest Template Types
 *
 * The digest template creates chapter-based books where each channel
 * becomes a chapter with blocks rendered in sequence.
 */

import type { BaseBuildOptions } from "@arena-epub/template-core";

/**
 * Digest template-specific build options
 */
export type DigestBuildOptions = BaseBuildOptions & {
  /** Include source links for each block */
  showSourceLinks?: boolean;
  /** Month for the digest (YYYY-MM format) */
  month?: string;
  /** Selection mode: month-range, last-n, or all */
  mode?: "month-range" | "last-n" | "all";
};

