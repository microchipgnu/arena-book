/**
 * @arena-epub/attention-schema
 *
 * Text-role schema for ATTENTION!-style book building.
 * Text is signal, not explanation.
 */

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
  Section,
  AttentionBook,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ClassificationContext,
  ClassificationResult,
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
  getAttentionStyles,
  getTitlePageStyles,
} from "./renderer.ts";

