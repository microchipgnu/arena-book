/**
 * Word limits and validation for ATTENTION!-style text fragments.
 *
 * Hard limits prevent "blog-post creep" — text should be signal, not content.
 */

import type { TextRole, TextFragment, Spread } from "./types.ts";

/**
 * Maximum word counts per text role.
 * These are hard limits — exceeding them is a validation error.
 */
export const ROLE_LIMITS: Record<TextRole, number> = {
  CAPTION: 20, // 1-2 lines
  ANNOTATION: 40, // Marginal notes
  FIELD_NOTE: 120, // Short observations
  CONTEXT: 200, // Rare framing (use sparingly)
  EXCERPT: 80, // Quoted material
  DEFINITION: 60, // Term definitions
  QUOTE: 100, // Attributed quotes
  MANIFESTO: 400, // Opening/section text (special)
};

/**
 * Descriptions for each role (for documentation/UI)
 */
export const ROLE_DESCRIPTIONS: Record<TextRole, string> = {
  CAPTION: "1-2 line image labels",
  ANNOTATION: "Marginal notes, callouts",
  FIELD_NOTE: "Short observational text",
  CONTEXT: "Rare framing text (use sparingly)",
  EXCERPT: "Quoted material from sources",
  DEFINITION: "Term definitions",
  QUOTE: "Attributed quotes",
  MANIFESTO: "Opening or section introduction",
};

/**
 * Count words in a text string.
 * Uses a simple whitespace split, handling edge cases.
 */
export function countWords(text: string): number {
  if (!text || text.trim().length === 0) {
    return 0;
  }

  const words = text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);

  return words.length;
}

/**
 * Get the word limit for a given role
 */
export function getWordLimitForRole(role: TextRole): number {
  return ROLE_LIMITS[role];
}

/**
 * Check if text is within the limit for its role
 */
export function isWithinLimit(text: string, role: TextRole): boolean {
  const wordCount = countWords(text);
  const limit = ROLE_LIMITS[role];
  return wordCount <= limit;
}

/**
 * Validation result type
 */
export type ValidationResult = {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
};

export type ValidationError = {
  code: "EXCEEDS_WORD_LIMIT" | "EMPTY_BODY" | "INVALID_ROLE";
  message: string;
  fragmentId?: string;
};

export type ValidationWarning = {
  code: "APPROACHING_LIMIT" | "NO_BINDING" | "LONG_FOR_ROLE";
  message: string;
  fragmentId?: string;
};

/**
 * Validate a single text fragment against its role constraints.
 */
export function validateFragment(fragment: TextFragment): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  if (!fragment.body || fragment.body.trim().length === 0) {
    errors.push({
      code: "EMPTY_BODY",
      message: "Text fragment body cannot be empty",
      fragmentId: fragment.id,
    });
    return { valid: false, errors, warnings };
  }

  const limit = ROLE_LIMITS[fragment.role];
  const actualWordCount = countWords(fragment.body);

  if (actualWordCount > limit) {
    errors.push({
      code: "EXCEEDS_WORD_LIMIT",
      message: `${fragment.role} exceeds word limit: ${actualWordCount}/${limit} words`,
      fragmentId: fragment.id,
    });
  }

  const threshold = Math.floor(limit * 0.8);
  if (actualWordCount > threshold && actualWordCount <= limit) {
    warnings.push({
      code: "APPROACHING_LIMIT",
      message: `${fragment.role} approaching word limit: ${actualWordCount}/${limit} words`,
      fragmentId: fragment.id,
    });
  }

  const bindingExpectedRoles: TextRole[] = ["CAPTION", "ANNOTATION"];
  if (bindingExpectedRoles.includes(fragment.role) && !fragment.binding) {
    warnings.push({
      code: "NO_BINDING",
      message: `${fragment.role} typically requires a binding to an image`,
      fragmentId: fragment.id,
    });
  }

  if (fragment.wordCount !== actualWordCount) {
    warnings.push({
      code: "LONG_FOR_ROLE",
      message: `Word count mismatch: stored ${fragment.wordCount}, actual ${actualWordCount}`,
      fragmentId: fragment.id,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate all text fragments in a spread
 */
export function validateSpread(spread: Spread): ValidationResult {
  const allErrors: ValidationError[] = [];
  const allWarnings: ValidationWarning[] = [];

  for (const fragment of spread.fragments) {
    const result = validateFragment(fragment);
    allErrors.push(...result.errors);
    allWarnings.push(...result.warnings);
  }

  if (spread.layout === "IMAGE_DOMINANT" && spread.images.length === 0) {
    allErrors.push({
      code: "INVALID_ROLE",
      message: "IMAGE_DOMINANT spread requires at least one image",
    });
  }

  if (spread.layout === "TEXT_DENSE" && spread.fragments.length === 0) {
    allErrors.push({
      code: "INVALID_ROLE",
      message: "TEXT_DENSE spread requires at least one text fragment",
    });
  }

  if (spread.layout === "TENSION" && spread.fragments.length < 2) {
    allWarnings.push({
      code: "LONG_FOR_ROLE",
      message: "TENSION spread typically requires at least two contrasting texts",
    });
  }

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
    warnings: allWarnings,
  };
}

