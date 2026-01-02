/**
 * @arena-epub/attention-schema
 *
 * DEPRECATED: This package is deprecated.
 * Use @arena-epub/template-attention instead.
 *
 * This module re-exports from the new template package for backwards compatibility.
 */

export {
  attentionTemplate,
  // Types
  type TextRole,
  type BindingType,
  type FragmentBinding,
  type TextFragment,
  type SpreadLayout,
  type Spread,
  type SpreadImage,
  type ImageDisplay,
  type AttentionSection,
  type AttentionBook,
  type ClassificationContext,
  type ClassificationResult,
  type AttentionBuildOptions,
  // Constraints & Validation
  ROLE_LIMITS,
  ROLE_DESCRIPTIONS,
  countWords,
  validateFragment,
  validateSpread,
  isWithinLimit,
  getWordLimitForRole,
  // Classification
  classifyTextRole,
  inferRoleFromLength,
  hasQuotePattern,
  hasDefinitionPattern,
  // Composition
  composeSpreads,
  composeSection,
  blockToFragment,
  blockToSpreadImage,
  blockHasImage,
  resetIdCounters,
  // Rendering
  renderSpread,
  renderSection,
  renderBookContent,
  renderTitlePage,
  // Styles
  getAttentionStyles,
} from "@arena-epub/template-attention";

// Legacy alias
export { getAttentionStyles as getTitlePageStyles } from "@arena-epub/template-attention";

// Re-export Section as legacy alias
export type { AttentionSection as Section } from "@arena-epub/template-attention";
