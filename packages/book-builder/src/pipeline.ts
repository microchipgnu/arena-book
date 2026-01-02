/**
 * Book Builder Pipeline
 *
 * Orchestrates the complete EPUB build process:
 * 1. Fetch data from Are.na
 * 2. Normalize blocks
 * 3. Download assets
 * 4. Call template for composition and rendering
 * 5. Assemble EPUB
 */

import { join } from "path";
import type { BlockModel, ChannelRef, AssetModel } from "@arena-epub/shared";
import type {
  Template,
  TemplateContext,
  BaseBuildOptions,
  BuildResult,
  RenderedPage,
} from "@arena-epub/template-core";
import { ArenaClient } from "@arena-epub/arena-client";
import { normalizeBlocks, createChannelRef } from "@arena-epub/normalizer";
import { AssetDownloader } from "@arena-epub/assets";
import { assembleEpub } from "./assemble.ts";

/**
 * Build an EPUB using the specified template
 */
export async function buildWithTemplate<
  TOptions extends BaseBuildOptions = BaseBuildOptions,
>(template: Template<TOptions>, options: TOptions): Promise<BuildResult> {
  const startTime = Date.now();

  console.log(`\n╔═══════════════════════════════════════════════════════════════╗`);
  console.log(`║  Arena EPUB Builder                                           ║`);
  console.log(`║  Template: ${template.name.padEnd(50)}║`);
  console.log(`╚═══════════════════════════════════════════════════════════════╝\n`);

  // Validate template-specific options if validator exists
  if (template.validateOptions) {
    const errors = template.validateOptions(options);
    if (errors.length > 0) {
      throw new Error(`Invalid options: ${errors.join(", ")}`);
    }
  }

  const cacheDir = options.cacheDir ?? join(process.cwd(), "cache");
  const arenaCacheDir = join(cacheDir, "arena");
  const assetsCacheDir = join(cacheDir, "assets");

  // Initialize clients
  const arenaToken = process.env.ARENA_TOKEN;
  const arenaClient = new ArenaClient({
    token: arenaToken,
    cacheDir: arenaCacheDir,
    noCache: options.noCache,
  });

  const assetDownloader = new AssetDownloader({
    cacheDir: assetsCacheDir,
    noCache: options.noCache,
  });

  // Fetch and normalize blocks from all channels
  console.log("◆ Fetching channels...");
  const blocksByChannel = new Map<ChannelRef, BlockModel[]>();

  for (const slug of options.channels) {
    console.log(`  └─ ${slug}`);

    const channel = await arenaClient.getChannel(slug);
    const channelRef = createChannelRef(channel);

    const rawBlocks = await arenaClient.getAllChannelBlocks(slug);
    const normalized = normalizeBlocks(rawBlocks, channelRef);

    blocksByChannel.set(channelRef, normalized);
    console.log(`     Found ${normalized.length} blocks`);
  }

  // Flatten all blocks for asset downloading
  const allBlocks = Array.from(blocksByChannel.values()).flat();

  if (allBlocks.length === 0) {
    throw new Error("No blocks found in channels");
  }

  // Download assets
  console.log("\n◆ Downloading assets...");
  const assets = await assetDownloader.downloadBlockAssets(allBlocks);
  console.log(`  └─ Downloaded ${assets.length} assets`);

  // Build URL to local path map
  const assetUrlMap = new Map<string, string>();
  for (const block of allBlocks) {
    if (block.image?.url) {
      const contentRef = assetDownloader.getAssetContentRef(block.image.url);
      if (contentRef) {
        assetUrlMap.set(block.image.url, contentRef);
      }
    }
  }

  // Create template context
  const context: TemplateContext = {
    blocksByChannel,
    assets,
    assetUrlMap,
    options,
  };

  // Compose content using template
  console.log("\n◆ Composing book structure...");
  const bookContent = template.compose(context, options);
  console.log(`  └─ ${bookContent.sections.length} sections`);

  // Render pages using template
  console.log("\n◆ Rendering pages...");
  const pages = template.render(bookContent, context, options);

  // Add title page
  let allPages: RenderedPage[];
  if (template.renderTitlePage) {
    const titlePage = template.renderTitlePage(bookContent, options);
    allPages = [titlePage, ...pages];
  } else {
    // Default title page
    const titlePage = createDefaultTitlePage(bookContent);
    allPages = [titlePage, ...pages];
  }

  console.log(`  └─ ${allPages.length} pages`);

  // Get styles
  const styles = template.getStyles(options);

  // Ensure output directory
  await Bun.write(join(options.outDir, ".gitkeep"), "");

  // Assemble EPUB
  console.log("\n◆ Assembling EPUB...");
  const filename = options.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const epubPath = join(options.outDir, `${filename}.epub`);

  await assembleEpub({
    title: bookContent.title,
    subtitle: bookContent.subtitle,
    language: bookContent.language,
    pages: allPages,
    assets,
    styles,
    outputPath: epubPath,
  });

  const durationMs = Date.now() - startTime;

  console.log(`\n✓ EPUB created: ${epubPath}`);
  console.log(`  └─ ${allPages.length} pages`);
  console.log(`  └─ ${assets.length} images`);
  console.log(`  └─ ${durationMs}ms\n`);

  return {
    epubPath,
    pageCount: allPages.length,
    assetCount: assets.length,
    durationMs,
  };
}

/**
 * Create a default title page if template doesn't provide one
 */
function createDefaultTitlePage(content: {
  title: string;
  subtitle?: string;
  authors: string[];
}): RenderedPage {
  const subtitleHtml = content.subtitle
    ? `<p class="subtitle">${escapeXml(content.subtitle)}</p>`
    : "";

  const authorsHtml =
    content.authors.length > 0
      ? `<p class="authors">${content.authors.map(escapeXml).join(" · ")}</p>`
      : "";

  return {
    id: "title-page",
    title: content.title,
    order: 0,
    xhtml: `<div class="title-page">
  <h1 class="title">${escapeXml(content.title)}</h1>
  ${subtitleHtml}
  ${authorsHtml}
</div>`,
  };
}

/**
 * Escape XML special characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

