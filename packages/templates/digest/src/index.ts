/**
 * @arena-epub/template-digest
 *
 * Digest-style template for creating monthly/periodic books.
 * Simple, readable layout with chapter-based organization.
 */

// Main template export
export { digestTemplate } from "./template.ts";

// Types
export type { DigestBuildOptions } from "./types.ts";

// Rendering utilities
export {
  renderBlock,
  renderChapter,
  renderTitlePage,
  renderCreditsPage,
  escapeXml,
  sanitizeForEpub,
  ensureBlockElement,
} from "./renderer.ts";

// Styles
export { getDigestStyles } from "./styles.ts";

