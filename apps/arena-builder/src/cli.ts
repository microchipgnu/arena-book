#!/usr/bin/env bun

/**
 * Arena EPUB Builder CLI
 *
 * Unified CLI for building EPUBs from Are.na channels using different templates.
 */

import { parseArgs } from "util";
import { join } from "path";
import type { Template, BaseBuildOptions } from "@arena-epub/template-core";
import { createTemplateRegistry } from "@arena-epub/template-core";
import { buildWithTemplate } from "@arena-epub/book-builder";
import { attentionTemplate } from "@arena-epub/template-attention";
import { digestTemplate } from "@arena-epub/template-digest";

// Register available templates
const registry = createTemplateRegistry();
registry.register(attentionTemplate);
registry.register(digestTemplate);

const USAGE = `
╔═══════════════════════════════════════════════════════════════════╗
║                    Arena EPUB Builder                             ║
╚═══════════════════════════════════════════════════════════════════╝

Usage:
  bun run apps/arena-builder/src/cli.ts build [options]

Commands:
  build       Build an EPUB from Are.na channels
  templates   List available templates

Build Options:
  --template, -t    Template to use (default: digest)
                    Available: ${registry.list().join(", ")}
  --title           Book title (required)
  --subtitle        Book subtitle
  --channels, -c    Comma-separated channel slugs (required)
  --out, -o         Output directory (default: ./editions)
  --language, -l    Language code (default: en)
  --month, -m       Month for digest template (YYYY-MM format)
  --no-cache        Disable caching
  --cache-dir       Cache directory (default: ./cache)
  --help, -h        Show this help message

Examples:
  # Build with ATTENTION! template
  bun run apps/arena-builder/src/cli.ts build \\
    --template attention \\
    --title "Arena Influences" \\
    --channels arena-influences

  # Build a monthly digest
  bun run apps/arena-builder/src/cli.ts build \\
    --template digest \\
    --title "Are.na Digest" \\
    --channels my-channel,other-channel \\
    --month 2026-01

  # List available templates
  bun run apps/arena-builder/src/cli.ts templates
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

function showTemplates(): void {
  console.log("\n╔═══════════════════════════════════════════════════════════════╗");
  console.log("║                    Available Templates                        ║");
  console.log("╠═══════════════════════════════════════════════════════════════╣");

  for (const name of registry.list()) {
    const template = registry.get(name);
    if (template) {
      const paddedName = name.padEnd(15);
      console.log(`║  ${paddedName} │ ${template.description.slice(0, 40).padEnd(40)} ║`);
    }
  }

  console.log("╚═══════════════════════════════════════════════════════════════╝\n");
}

async function runBuild(
  templateName: string,
  options: BaseBuildOptions & Record<string, unknown>
): Promise<void> {
  const template = registry.get(templateName);

  if (!template) {
    showError(`Unknown template: ${templateName}. Available: ${registry.list().join(", ")}`);
  }

  try {
    const result = await buildWithTemplate(template, options);
    console.log(`\n✓ Build complete!`);
    console.log(`  └─ EPUB: ${result.epubPath}`);
    console.log(`  └─ Pages: ${result.pageCount}`);
    console.log(`  └─ Assets: ${result.assetCount}`);
    console.log(`  └─ Duration: ${result.durationMs}ms\n`);
  } catch (error) {
    console.error("\n✗ Build failed:", error);
    process.exit(1);
  }
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      template: { type: "string", short: "t", default: "digest" },
      title: { type: "string" },
      subtitle: { type: "string" },
      channels: { type: "string", short: "c" },
      out: { type: "string", short: "o" },
      language: { type: "string", short: "l", default: "en" },
      month: { type: "string", short: "m" },
      "no-cache": { type: "boolean", default: false },
      "cache-dir": { type: "string" },
      "show-source-links": { type: "boolean", default: true },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  // Show help
  if (values.help || positionals.length === 0) {
    showHelp();
  }

  const command = positionals[0];

  switch (command) {
    case "templates":
      showTemplates();
      break;

    case "build": {
      // Validate required options
      if (!values.title) {
        showError("--title is required");
      }

      if (!values.channels) {
        showError("--channels is required");
      }

      // Parse channels
      const channels = values.channels
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (channels.length === 0) {
        showError("At least one channel is required");
      }

      // Determine output directory
      const templateName = values.template ?? "digest";
      const outDir =
        values.out ??
        join(process.cwd(), "editions", templateName);

      // Build options
      const buildOptions: BaseBuildOptions & Record<string, unknown> = {
        title: values.title,
        subtitle: values.subtitle,
        channels,
        outDir,
        language: values.language ?? "en",
        noCache: values["no-cache"],
        cacheDir: values["cache-dir"],
        // Template-specific options
        month: values.month,
        showSourceLinks: values["show-source-links"],
      };

      console.log("═══════════════════════════════════════════════════════");
      console.log("       Arena EPUB Builder");
      console.log("═══════════════════════════════════════════════════════");
      console.log(`Template:  ${templateName}`);
      console.log(`Title:     ${buildOptions.title}`);
      console.log(`Channels:  ${buildOptions.channels.join(", ")}`);
      console.log(`Language:  ${buildOptions.language}`);
      console.log(`Output:    ${buildOptions.outDir}`);
      console.log("═══════════════════════════════════════════════════════\n");

      await runBuild(templateName, buildOptions);
      break;
    }

    default:
      showError(`Unknown command: ${command}`);
  }
}

main();

