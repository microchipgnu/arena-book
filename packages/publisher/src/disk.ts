import { join } from "path";
import type { EditionManifest } from "@arena-epub/shared";

type PublishOptions = {
  outDir: string;
  month: string;
};

/**
 * Ensure the output directory exists
 */
export async function ensureOutputDir(outDir: string): Promise<void> {
  await Bun.$`mkdir -p ${outDir}`.quiet();
}

/**
 * Get the EPUB output path
 */
export function getEpubPath(options: PublishOptions): string {
  return join(options.outDir, `arena-${options.month}.epub`);
}

/**
 * Get the manifest output path
 */
export function getManifestPath(options: PublishOptions): string {
  return join(options.outDir, "edition.json");
}

/**
 * Get the build log output path
 */
export function getBuildLogPath(options: PublishOptions): string {
  return join(options.outDir, "build.log");
}

/**
 * Write the edition manifest
 */
export async function writeManifest(
  manifest: EditionManifest,
  options: PublishOptions
): Promise<void> {
  await ensureOutputDir(options.outDir);
  const path = getManifestPath(options);
  await Bun.write(path, JSON.stringify(manifest, null, 2));
  console.log(`[publisher] Wrote manifest: ${path}`);
}

/**
 * Write the build log
 */
export async function writeBuildLog(
  log: string,
  options: PublishOptions
): Promise<void> {
  await ensureOutputDir(options.outDir);
  const path = getBuildLogPath(options);
  await Bun.write(path, log);
  console.log(`[publisher] Wrote build log: ${path}`);
}

/**
 * Simple build logger
 */
export class BuildLogger {
  private logs: string[] = [];
  private startTime: number;

  constructor() {
    this.startTime = Date.now();
  }

  log(message: string): void {
    const timestamp = new Date().toISOString();
    const entry = `[${timestamp}] ${message}`;
    this.logs.push(entry);
    console.log(message);
  }

  error(message: string): void {
    const timestamp = new Date().toISOString();
    const entry = `[${timestamp}] ERROR: ${message}`;
    this.logs.push(entry);
    console.error(message);
  }

  getLog(): string {
    const duration = Date.now() - this.startTime;
    const footer = `\n--- Build completed in ${duration}ms ---`;
    return this.logs.join("\n") + footer;
  }
}

