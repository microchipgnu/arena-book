/**
 * ATTENTION!-style text schema types
 *
 * Text is signal, not explanation. Each text fragment has an explicit role
 * that constrains its purpose and length.
 */

import type { ImageRef } from "@arena-epub/shared";

/**
 * Text roles define the purpose and constraints of text fragments.
 * These roles prevent "blog-post creep" by enforcing editorial discipline.
 */
export type TextRole =
  | "CAPTION" // 1-2 line image labels
  | "ANNOTATION" // Marginal notes, callouts
  | "CONTEXT" // Rare framing text
  | "EXCERPT" // Quoted material
  | "FIELD_NOTE" // Short observational text
  | "DEFINITION" // Term definitions
  | "QUOTE" // Attributed quotes
  | "MANIFESTO"; // Opening/section text (special)

/**
 * Binding types for linking text fragments to visual elements
 */
export type BindingType =
  | "PROXIMITY" // Spatial closeness
  | "NUMBERED" // Numbered label reference
  | "FOOTNOTE" // Footnote symbol
  | "ARROW"; // Visual arrow indicator

/**
 * Fragment binding links text to images or other elements
 */
export type FragmentBinding = {
  type: BindingType;
  targetId: string; // ID of the image or element being referenced
  label?: string; // Optional label (e.g., "1", "†", "a")
};

/**
 * A text fragment with an explicit role.
 * Text should point, not summarize. It stabilizes meaning briefly.
 */
export type TextFragment = {
  id: string;
  role: TextRole;
  body: string;
  wordCount: number;
  binding?: FragmentBinding;
  attribution?: string; // For QUOTE role: who said it
  source?: string; // Optional source reference
};

/**
 * Spread layout types define page composition rules.
 * Each spread should obey at least one constraint.
 */
export type SpreadLayout =
  | "IMAGE_DOMINANT" // One dominant image + subordinate text
  | "TEXT_DENSE" // Text-only page, ultra-dense
  | "TENSION" // Two texts in contrast (contradictory, different eras)
  | "DIAGRAM"; // Text as diagram (lists, numbered steps, labels)

/**
 * A spread is the atomic unit of layout in ATTENTION!-style books.
 * It represents one or two facing pages with composed elements.
 */
export type Spread = {
  id: string;
  layout: SpreadLayout;
  images: SpreadImage[];
  fragments: TextFragment[];
  order: number; // Position in the book
};

/**
 * Image reference within a spread, with display properties
 */
export type SpreadImage = {
  id: string;
  image: ImageRef;
  display: ImageDisplay;
};

/**
 * How an image should be displayed within a spread
 */
export type ImageDisplay =
  | "FULL_BLEED" // Edge to edge
  | "CONTAINED" // With margins
  | "THUMBNAIL"; // Small reference

/**
 * A section groups spreads under a thematic heading.
 * Sections can have manifesto-style introductions.
 */
export type Section = {
  id: string;
  title: string;
  introduction?: TextFragment; // MANIFESTO role expected
  spreads: Spread[];
};

/**
 * The complete ATTENTION!-style book model
 */
export type AttentionBook = {
  title: string;
  subtitle?: string;
  authors: string[];
  language: string;
  sections: Section[];
  colophon?: TextFragment; // End notes / credits
};

/**
 * Validation result for text fragments
 */
export type ValidationResult = {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
};

/**
 * Validation error (hard failure)
 */
export type ValidationError = {
  code: "EXCEEDS_WORD_LIMIT" | "EMPTY_BODY" | "INVALID_ROLE";
  message: string;
  fragmentId?: string;
};

/**
 * Validation warning (soft issue)
 */
export type ValidationWarning = {
  code: "APPROACHING_LIMIT" | "NO_BINDING" | "LONG_FOR_ROLE";
  message: string;
  fragmentId?: string;
};

/**
 * Context for role classification from Are.na blocks
 */
export type ClassificationContext = {
  hasAdjacentImage: boolean;
  isFirstInChannel: boolean;
  previousBlockKind?: string;
  nextBlockKind?: string;
  channelTitle?: string;
};

/**
 * Result of role classification with confidence
 */
export type ClassificationResult = {
  role: TextRole;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  reason: string;
};

