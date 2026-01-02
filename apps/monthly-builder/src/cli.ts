#!/usr/bin/env bun

import { parseArgs } from "util";
import { join } from "path";
import type { BuildOptions, SelectionMode } from "@arena-epub/shared";
import { buildEdition } from "./commands/build.ts";

const USAGE = `
Are.na Monthly EPUB Builder

Usage:
  bun run apps/monthly-builder/src/cli.ts build [options]

Commands:
  build    Build an EPUB from Are.na channels

Options:
  --month, -m       Month to build (YYYY-MM format, required)
  --channels, -c    Comma-separated channel slugs (required)
  --mode            Selection mode: month-range, last-n, or all (default: month-range)
  --language, -l    Language code (default: en)
  --out, -o         Output directory (default: ./editions/YYYY-MM)
  --no-cache        Disable caching
  --cache-dir       Cache directory (default: ./cache)
  --help, -h        Show this help message

Examples:
  bun run apps/monthly-builder/src/cli.ts build --month 2026-01 --channels my-channel
  bun run apps/monthly-builder/src/cli.ts build -m 2026-01 -c channel-1,channel-2 --mode all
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

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
      month: { type: "string", short: "m" },
      channels: { type: "string", short: "c" },
      mode: { type: "string" },
      language: { type: "string", short: "l", default: "en" },
      out: { type: "string", short: "o" },
      "no-cache": { type: "boolean", default: false },
      "cache-dir": { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  // Show help
  if (values.help || positionals.length === 0) {
    showHelp();
  }

  const command = positionals[0];

  if (command !== "build") {
    showError(`Unknown command: ${command}`);
  }

  // Validate required options
  if (!values.month) {
    showError("--month is required (e.g., --month 2026-01)");
  }

  if (!values.channels) {
    showError("--channels is required (e.g., --channels my-channel,other-channel)");
  }

  // Parse month format
  const monthRegex = /^\d{4}-\d{2}$/;
  if (!monthRegex.test(values.month)) {
    showError("--month must be in YYYY-MM format (e.g., 2026-01)");
  }

  // Parse channels
  const channels = values.channels.split(",").map((s) => s.trim()).filter(Boolean);
  if (channels.length === 0) {
    showError("At least one channel is required");
  }

  // Parse mode
  const validModes: SelectionMode[] = ["month-range", "last-n", "all"];
  const mode = (values.mode as SelectionMode) || "month-range";
  if (!validModes.includes(mode)) {
    showError(`--mode must be one of: ${validModes.join(", ")}`);
  }

  // Build options
  const options: BuildOptions = {
    month: values.month,
    channels,
    mode,
    language: values.language ?? "en",
    outDir: values.out ?? join(process.cwd(), "editions", values.month),
    noCache: values["no-cache"],
    cacheDir: values["cache-dir"],
  };

  console.log("═══════════════════════════════════════════════════════");
  console.log("       Are.na Monthly EPUB Builder");
  console.log("═══════════════════════════════════════════════════════");
  console.log(`Month:     ${options.month}`);
  console.log(`Channels:  ${options.channels.join(", ")}`);
  console.log(`Mode:      ${options.mode}`);
  console.log(`Language:  ${options.language}`);
  console.log(`Output:    ${options.outDir}`);
  console.log("═══════════════════════════════════════════════════════\n");

  try {
    await buildEdition(options);
    console.log("\n✓ Build successful!");
  } catch (error) {
    console.error("\n✗ Build failed:", error);
    process.exit(1);
  }
}

main();

