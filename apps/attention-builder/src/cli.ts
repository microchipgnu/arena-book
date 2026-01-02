#!/usr/bin/env bun

/**
 * ATTENTION! Book Builder CLI
 *
 * Build ATTENTION!-style EPUBs from Are.na channels.
 * Text is signal, not explanation.
 */

import { parseArgs } from "util";
import { join } from "path";
import {
  classifyTextRole,
  validateFragment,
  countWords,
  ROLE_LIMITS,
  ROLE_DESCRIPTIONS,
  type TextRole,
  type TextFragment,
  type ClassificationContext,
} from "@arena-epub/attention-schema";
import { buildAttentionEdition } from "./commands/build.ts";

const USAGE = `
╔═══════════════════════════════════════════════════════════════════╗
║                    ATTENTION! Book Builder                        ║
║                                                                   ║
║          Text is signal, not explanation.                        ║
╚═══════════════════════════════════════════════════════════════════╝

Usage:
  bun run apps/attention-builder/src/cli.ts <command> [options]

Commands:
  build       Build an ATTENTION!-style EPUB from Are.na channels
  analyze     Analyze text and classify into roles
  validate    Validate text fragments against role constraints
  roles       Show all available text roles and their limits

Build Options:
  --title, -t       Book title (required for build)
  --subtitle, -s    Book subtitle
  --channels, -c    Comma-separated channel slugs (required for build)
  --out, -o         Output directory (default: ./editions/attention)
  --no-cache        Disable caching

Analyze/Validate Options:
  --text            Text to analyze or validate
  --role, -r        Role to validate against (for validate command)
  --context         Classification context as JSON
  --help, -h        Show this help message

Examples:
  # Build an ATTENTION! edition
  bun run apps/attention-builder/src/cli.ts build -t "Arena Influences" -c arena-influences

  # Analyze text to determine best role
  bun run apps/attention-builder/src/cli.ts analyze --text "First observed in 1984."

  # Validate text against a specific role
  bun run apps/attention-builder/src/cli.ts validate --text "Short caption" -r CAPTION

  # Show all roles
  bun run apps/attention-builder/src/cli.ts roles
`;

function showHelp(): void {
  console.log(USAGE);
  process.exit(0);
}

function showError(message: string): never {
  console.error(`Error: ${message}\n`);
  console.error("Run with --help for usage information.");
  process.exit(1);
}

/**
 * Show all available text roles and their constraints
 */
function showRoles(): void {
  console.log("\n╔═══════════════════════════════════════════════════════════════╗");
  console.log("║                      TEXT ROLES                              ║");
  console.log("╠═══════════════════════════════════════════════════════════════╣");

  const roles = Object.keys(ROLE_LIMITS) as TextRole[];

  for (const role of roles) {
    const limit = ROLE_LIMITS[role];
    const desc = ROLE_DESCRIPTIONS[role];
    const paddedRole = role.padEnd(12);
    const paddedLimit = `${limit} words`.padStart(10);
    console.log(`║  ${paddedRole} │ ${paddedLimit} │ ${desc.padEnd(30)} ║`);
  }

  console.log("╚═══════════════════════════════════════════════════════════════╝\n");
}

/**
 * Analyze text and suggest a role
 */
function analyzeText(text: string, contextJson?: string): void {
  const context: ClassificationContext = contextJson
    ? JSON.parse(contextJson)
    : {
        hasAdjacentImage: false,
        isFirstInChannel: false,
      };

  const result = classifyTextRole(text, context);
  const wordCount = countWords(text);
  const limit = ROLE_LIMITS[result.role];
  const ratio = ((wordCount / limit) * 100).toFixed(0);

  console.log("\n┌─────────────────────────────────────────────────────┐");
  console.log("│                 TEXT ANALYSIS                       │");
  console.log("├─────────────────────────────────────────────────────┤");
  console.log(`│  Text:       "${text.slice(0, 40)}${text.length > 40 ? "..." : ""}"`);
  console.log(`│  Words:      ${wordCount}`);
  console.log("├─────────────────────────────────────────────────────┤");
  console.log(`│  Role:       ${result.role}`);
  console.log(`│  Confidence: ${result.confidence}`);
  console.log(`│  Reason:     ${result.reason}`);
  console.log("├─────────────────────────────────────────────────────┤");
  console.log(`│  Limit:      ${limit} words (${ratio}% used)`);
  console.log("└─────────────────────────────────────────────────────┘\n");
}

/**
 * Validate text against a specific role
 */
function validateText(text: string, role: TextRole): void {
  const wordCount = countWords(text);

  const fragment: TextFragment = {
    id: "cli-test",
    role,
    body: text,
    wordCount,
  };

  const result = validateFragment(fragment);
  const limit = ROLE_LIMITS[role];

  console.log("\n┌─────────────────────────────────────────────────────┐");
  console.log("│                 VALIDATION RESULT                   │");
  console.log("├─────────────────────────────────────────────────────┤");
  console.log(`│  Role:       ${role}`);
  console.log(`│  Words:      ${wordCount} / ${limit}`);
  console.log(`│  Valid:      ${result.valid ? "✓ YES" : "✗ NO"}`);

  if (result.errors.length > 0) {
    console.log("├─────────────────────────────────────────────────────┤");
    console.log("│  ERRORS:");
    for (const error of result.errors) {
      console.log(`│    ✗ ${error.message}`);
    }
  }

  if (result.warnings.length > 0) {
    console.log("├─────────────────────────────────────────────────────┤");
    console.log("│  WARNINGS:");
    for (const warning of result.warnings) {
      console.log(`│    ⚠ ${warning.message}`);
    }
  }

  console.log("└─────────────────────────────────────────────────────┘\n");
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      title: { type: "string", short: "t" },
      subtitle: { type: "string", short: "s" },
      channels: { type: "string", short: "c" },
      out: { type: "string", short: "o" },
      "no-cache": { type: "boolean", default: false },
      "cache-dir": { type: "string" },
      text: { type: "string" },
      role: { type: "string", short: "r" },
      context: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help || positionals.length === 0) {
    showHelp();
  }

  const command = positionals[0];

  switch (command) {
    case "roles":
      showRoles();
      break;

    case "analyze":
      if (!values.text) {
        showError("--text is required for analyze command");
      }
      analyzeText(values.text, values.context);
      break;

    case "validate":
      if (!values.text) {
        showError("--text is required for validate command");
      }
      if (!values.role) {
        showError("--role is required for validate command");
      }
      const validRoles = Object.keys(ROLE_LIMITS);
      if (!validRoles.includes(values.role)) {
        showError(`--role must be one of: ${validRoles.join(", ")}`);
      }
      validateText(values.text, values.role as TextRole);
      break;

    case "build":
      if (!values.title) {
        showError("--title is required for build command");
      }
      if (!values.channels) {
        showError("--channels is required for build command");
      }
      const channels = values.channels.split(",").map((s) => s.trim()).filter(Boolean);
      if (channels.length === 0) {
        showError("At least one channel is required");
      }
      try {
        await buildAttentionEdition({
          title: values.title,
          subtitle: values.subtitle,
          channels,
          outDir: values.out ?? join(process.cwd(), "editions", "attention"),
          noCache: values["no-cache"],
          cacheDir: values["cache-dir"],
        });
      } catch (error) {
        console.error("\n✗ Build failed:", error);
        process.exit(1);
      }
      break;

    default:
      showError(`Unknown command: ${command}`);
  }
}

main();

