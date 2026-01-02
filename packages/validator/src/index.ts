/**
 * EPUB validation using EPUBCheck
 *
 * EPUBCheck is a Java-based tool, so we run it as a subprocess.
 * It can be installed via:
 * - Homebrew: brew install epubcheck
 * - Direct download from https://github.com/w3c/epubcheck/releases
 */

type ValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
  info: string[];
};

/**
 * Check if EPUBCheck is available
 */
export async function isEpubCheckAvailable(): Promise<boolean> {
  try {
    const result = await Bun.$`which epubcheck`.quiet();
    return result.exitCode === 0;
  } catch {
    return false;
  }
}

/**
 * Validate an EPUB file using EPUBCheck
 */
export async function validateEpub(epubPath: string): Promise<ValidationResult> {
  const result: ValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
    info: [],
  };

  // Check if EPUBCheck is available
  const available = await isEpubCheckAvailable();
  if (!available) {
    console.warn("[validator] EPUBCheck not found. Skipping validation.");
    console.warn("[validator] Install with: brew install epubcheck");
    result.info.push("EPUBCheck not installed - validation skipped");
    return result;
  }

  try {
    console.log(`[validator] Validating: ${epubPath}`);

    // Run EPUBCheck
    const proc = await Bun.$`epubcheck ${epubPath} 2>&1`.quiet().nothrow();
    const output = proc.stdout.toString();

    // Parse output
    const lines = output.split("\n");

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.includes("ERROR")) {
        result.errors.push(trimmed);
        result.valid = false;
      } else if (trimmed.includes("WARNING")) {
        result.warnings.push(trimmed);
      } else if (
        trimmed.includes("INFO") ||
        trimmed.includes("Check finished")
      ) {
        result.info.push(trimmed);
      }
    }

    if (result.valid) {
      console.log("[validator] EPUB is valid!");
    } else {
      console.error(`[validator] EPUB has ${result.errors.length} error(s)`);
      for (const error of result.errors) {
        console.error(`  - ${error}`);
      }
    }

    if (result.warnings.length > 0) {
      console.warn(`[validator] ${result.warnings.length} warning(s)`);
      for (const warning of result.warnings) {
        console.warn(`  - ${warning}`);
      }
    }

    return result;
  } catch (error) {
    console.error("[validator] Error running EPUBCheck:", error);
    result.valid = false;
    result.errors.push(`Validation error: ${String(error)}`);
    return result;
  }
}

/**
 * Validate EPUB and throw if invalid
 */
export async function validateEpubOrThrow(epubPath: string): Promise<void> {
  const result = await validateEpub(epubPath);
  if (!result.valid) {
    throw new Error(
      `EPUB validation failed with ${result.errors.length} error(s):\n${result.errors.join("\n")}`
    );
  }
}

