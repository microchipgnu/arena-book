import { join } from "path";
import type {
  BuildOptions,
  BookModel,
  BlockModel,
  ChannelRef,
  EditionManifest,
  SelectionMode,
} from "@arena-epub/shared";
import { ArenaClient } from "@arena-epub/arena-client";
import { normalizeBlocks, createChannelRef } from "@arena-epub/normalizer";
import { renderChapter, getDefaultStyles } from "@arena-epub/renderer";
import { AssetDownloader } from "@arena-epub/assets";
import { buildEpub, createTitlePage, createCreditsPage } from "@arena-epub/book-builder";
import { validateEpub } from "@arena-epub/validator";
import {
  ensureOutputDir,
  getEpubPath,
  writeManifest,
  writeBuildLog,
  BuildLogger,
} from "@arena-epub/publisher";

/**
 * Build an EPUB from Are.na channels
 */
export async function buildEdition(options: BuildOptions): Promise<void> {
  const logger = new BuildLogger();
  logger.log(`Starting build for ${options.month}`);
  logger.log(`Channels: ${options.channels.join(", ")}`);
  logger.log(`Mode: ${options.mode}`);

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

  // Collect blocks from all channels
  const channelBlocks = new Map<ChannelRef, BlockModel[]>();
  const allBlockIds: string[] = [];
  const channelRefs: ChannelRef[] = [];

  for (const slug of options.channels) {
    logger.log(`Fetching channel: ${slug}`);

    try {
      // Get channel metadata
      const channel = await arenaClient.getChannel(slug);
      const channelRef = createChannelRef(channel);
      channelRefs.push(channelRef);

      // Get blocks based on mode
      let rawBlocks;
      switch (options.mode) {
        case "month-range":
          rawBlocks = await arenaClient.getBlocksForMonth(slug, options.month);
          break;
        case "last-n":
          // Default to last 50 blocks if not specified
          rawBlocks = await arenaClient.getLastNBlocks(slug, 50);
          break;
        case "all":
          rawBlocks = await arenaClient.getAllChannelBlocks(slug);
          break;
        default:
          rawBlocks = await arenaClient.getBlocksForMonth(slug, options.month);
      }

      logger.log(`  Found ${rawBlocks.length} blocks`);

      // Normalize blocks
      const normalized = normalizeBlocks(rawBlocks, channelRef);
      channelBlocks.set(channelRef, normalized);
      allBlockIds.push(...normalized.map((b) => b.id));
    } catch (error) {
      logger.error(`Failed to fetch channel ${slug}: ${error}`);
      throw error;
    }
  }

  // Count total blocks
  let totalBlocks = 0;
  for (const blocks of channelBlocks.values()) {
    totalBlocks += blocks.length;
  }

  if (totalBlocks === 0) {
    logger.error("No blocks found! Check your channel slugs and date range.");
    throw new Error("No blocks to include in the EPUB");
  }

  logger.log(`Total blocks: ${totalBlocks}`);

  // Download assets (images)
  logger.log("Downloading assets...");
  const allBlocks = [...channelBlocks.values()].flat();
  const assets = await assetDownloader.downloadBlockAssets(allBlocks);
  logger.log(`Downloaded ${assets.length} assets`);

  // Update blocks with local image hrefs
  for (const [channelRef, blocks] of channelBlocks) {
    const updated = assetDownloader.updateBlockImageUrls(blocks);
    channelBlocks.set(channelRef, updated);
  }

  // Render chapters
  logger.log("Rendering chapters...");
  const chapters = [];

  // Add title page
  const titlePage = createTitlePage(
    `Are.na Digest`,
    options.month,
    [] // No authors specified
  );
  chapters.push(titlePage);

  // Add channel chapters
  for (const [channelRef, blocks] of channelBlocks) {
    if (blocks.length > 0) {
      const chapter = renderChapter(channelRef, blocks);
      chapters.push(chapter);
      logger.log(`  Chapter: ${channelRef.title} (${blocks.length} blocks)`);
    }
  }

  // Add credits page
  const creditsPage = createCreditsPage(
    options.month,
    channelRefs.length,
    totalBlocks
  );
  chapters.push(creditsPage);

  // Build the book model
  const book: BookModel = {
    title: `Are.na Digest - ${options.month}`,
    description: `A curated collection from Are.na for ${options.month}`,
    language: options.language,
    authors: [],
    modifiedISO: new Date().toISOString(),
    chapters,
    assets,
    css: getDefaultStyles(),
  };

  // Ensure output directory exists
  await ensureOutputDir(options.outDir);

  // Build EPUB
  const epubPath = getEpubPath({ outDir: options.outDir, month: options.month });
  logger.log(`Building EPUB: ${epubPath}`);
  await buildEpub(book, epubPath);

  // Validate EPUB
  logger.log("Validating EPUB...");
  await validateEpub(epubPath);

  // Write manifest
  const manifest: EditionManifest = {
    month: options.month,
    channels: channelRefs,
    blockIds: allBlockIds,
    builtAt: new Date().toISOString(),
    mode: options.mode,
    language: options.language,
  };
  await writeManifest(manifest, { outDir: options.outDir, month: options.month });

  // Write build log
  await writeBuildLog(logger.getLog(), { outDir: options.outDir, month: options.month });

  logger.log(`Build complete! EPUB saved to: ${epubPath}`);
}

