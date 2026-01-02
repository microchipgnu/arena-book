/**
 * Role classification heuristics for Are.na text blocks.
 *
 * Infers the most appropriate TextRole based on content analysis
 * and contextual signals. Classification can always be overridden manually.
 */

import type {
  TextRole,
  ClassificationContext,
  ClassificationResult,
} from "./types.ts";
import { countWords, ROLE_LIMITS } from "./constraints.ts";

/**
 * Patterns that suggest a QUOTE role
 */
const QUOTE_PATTERNS = [
  /^["'""]/, // Starts with quotation mark
  /["'""]$/, // Ends with quotation mark
  /^—\s/, // Starts with em-dash (attribution style)
  /\s—\s*[A-Z]/, // Has attribution after em-dash
  /^\*.*\*$/, // Italicized (markdown)
  /^>\s/, // Blockquote markdown
];

/**
 * Patterns that suggest a DEFINITION role
 */
const DEFINITION_PATTERNS = [
  /^[A-Z][a-z]+:\s/, // "Term: definition"
  /^\([a-z]+\)\s/i, // "(noun) definition"
  /^[A-Za-z]+\s+[-–—]\s+/, // "Term — definition"
  /^The\s+\w+\s+is\s+/, // "The X is..."
  /^A\s+\w+\s+is\s+/, // "A X is..."
  /^def\.\s/i, // "def. ..."
];

/**
 * Patterns that suggest a FIELD_NOTE role
 */
const FIELD_NOTE_PATTERNS = [
  /^Note:/i,
  /^Observation:/i,
  /^Noted:/i,
  /^First observed/i,
  /^Last seen/i,
  /^\d{4}[-/]\d{2}/, // Starts with date
  /^cf\.\s/i, // "cf. ..."
  /^See also:/i,
  /^NB:/i,
];

/**
 * Patterns that suggest an EXCERPT role
 */
const EXCERPT_PATTERNS = [
  /\[\.{3}\]/, // [...] ellipsis
  /\.{3}$/, // Ends with ...
  /^\.{3}/, // Starts with ...
  /\(p\.\s*\d+\)/, // Page reference
  /\(ibid\.?\)/i, // ibid reference
  /^\[from\s/i, // "[from ..."
];

/**
 * Check if text matches any of the given patterns
 */
function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

/**
 * Check if text has quote-like patterns
 */
export function hasQuotePattern(text: string): boolean {
  return matchesAny(text, QUOTE_PATTERNS);
}

/**
 * Check if text has definition-like patterns
 */
export function hasDefinitionPattern(text: string): boolean {
  return matchesAny(text, DEFINITION_PATTERNS);
}

/**
 * Infer role based purely on text length
 */
export function inferRoleFromLength(wordCount: number): TextRole {
  if (wordCount <= ROLE_LIMITS.CAPTION) {
    return "CAPTION";
  }
  if (wordCount <= ROLE_LIMITS.ANNOTATION) {
    return "ANNOTATION";
  }
  if (wordCount <= ROLE_LIMITS.FIELD_NOTE) {
    return "FIELD_NOTE";
  }
  if (wordCount <= ROLE_LIMITS.CONTEXT) {
    return "CONTEXT";
  }
  // Anything longer defaults to MANIFESTO (the most permissive)
  return "MANIFESTO";
}

/**
 * Classify text into an appropriate role based on content and context.
 *
 * Heuristics (in priority order):
 * 1. Quote patterns → QUOTE
 * 2. Definition patterns → DEFINITION
 * 3. Field note patterns → FIELD_NOTE
 * 4. Excerpt patterns → EXCERPT
 * 5. Short text near image → CAPTION
 * 6. First block in channel + long → MANIFESTO
 * 7. Length-based fallback
 */
export function classifyTextRole(
  text: string,
  context: ClassificationContext
): ClassificationResult {
  const trimmed = text.trim();
  const wordCount = countWords(trimmed);

  // Empty or near-empty text
  if (wordCount === 0) {
    return {
      role: "CAPTION",
      confidence: "LOW",
      reason: "Empty text defaults to CAPTION",
    };
  }

  // Check for quote patterns (high priority)
  if (hasQuotePattern(trimmed)) {
    return {
      role: "QUOTE",
      confidence: "HIGH",
      reason: "Text matches quote patterns (quotation marks, attribution)",
    };
  }

  // Check for definition patterns
  if (hasDefinitionPattern(trimmed)) {
    return {
      role: "DEFINITION",
      confidence: "HIGH",
      reason: "Text matches definition patterns (term: definition format)",
    };
  }

  // Check for field note patterns
  if (matchesAny(trimmed, FIELD_NOTE_PATTERNS)) {
    return {
      role: "FIELD_NOTE",
      confidence: "HIGH",
      reason: "Text matches field note patterns (observational markers)",
    };
  }

  // Check for excerpt patterns
  if (matchesAny(trimmed, EXCERPT_PATTERNS)) {
    return {
      role: "EXCERPT",
      confidence: "MEDIUM",
      reason: "Text matches excerpt patterns (ellipses, page references)",
    };
  }

  // Short text adjacent to image → CAPTION
  if (
    context.hasAdjacentImage &&
    wordCount <= ROLE_LIMITS.CAPTION
  ) {
    return {
      role: "CAPTION",
      confidence: "HIGH",
      reason: "Short text adjacent to image",
    };
  }

  // Short text adjacent to image but slightly longer → ANNOTATION
  if (
    context.hasAdjacentImage &&
    wordCount <= ROLE_LIMITS.ANNOTATION
  ) {
    return {
      role: "ANNOTATION",
      confidence: "MEDIUM",
      reason: "Medium text adjacent to image",
    };
  }

  // First block in channel with substantial length → potential MANIFESTO
  if (context.isFirstInChannel && wordCount > ROLE_LIMITS.CONTEXT) {
    return {
      role: "MANIFESTO",
      confidence: "MEDIUM",
      reason: "First block in channel with substantial length",
    };
  }

  // Fallback to length-based classification
  const inferredRole = inferRoleFromLength(wordCount);

  // Determine confidence based on how well the length fits the role
  const limit = ROLE_LIMITS[inferredRole];
  const ratio = wordCount / limit;

  let confidence: "HIGH" | "MEDIUM" | "LOW";
  if (ratio > 0.5 && ratio <= 1) {
    confidence = "MEDIUM";
  } else if (ratio <= 0.5) {
    confidence = "LOW";
  } else {
    confidence = "LOW";
  }

  return {
    role: inferredRole,
    confidence,
    reason: `Length-based classification: ${wordCount} words fits ${inferredRole}`,
  };
}

