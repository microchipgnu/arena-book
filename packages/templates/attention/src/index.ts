/**
 * @arena-epub/template-attention
 *
 * ATTENTION!-style template for creating editorial books.
 * Text is signal, not explanation.
 */

// Main template export
export { attentionTemplate } from "./template.ts";

// Types
export type {
  TextRole,
  BindingType,
  FragmentBinding,
  TextFragment,
  SpreadLayout,
  Spread,
  SpreadImage,
  ImageDisplay,
  AttentionSection,
  AttentionBook,
  ClassificationContext,
  ClassificationResult,
  AttentionBuildOptions,
} from "./types.ts";

// Constraints & Validation
export {
  ROLE_LIMITS,
  ROLE_DESCRIPTIONS,
  countWords,
  validateFragment,
  validateSpread,
  isWithinLimit,
  getWordLimitForRole,
} from "./constraints.ts";

// Classification
export {
  classifyTextRole,
  inferRoleFromLength,
  hasQuotePattern,
  hasDefinitionPattern,
} from "./classify.ts";

// Composition
export {
  composeSpreads,
  composeSection,
  blockToFragment,
  blockToSpreadImage,
  blockHasImage,
  resetIdCounters,
} from "./composer.ts";

// Rendering
export {
  renderSpread,
  renderSection,
  renderBookContent,
  renderTitlePage,
} from "./renderer.ts";

// Styles
export { getAttentionStyles } from "./styles.ts";

