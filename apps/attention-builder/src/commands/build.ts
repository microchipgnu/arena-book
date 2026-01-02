/**
 * ATTENTION! Build Command
 *
 * Build an ATTENTION!-style EPUB from Are.na channels.
 */

import { join } from "path";
import {
  Epub,
  XHTML,
  XHTMLBuilder,
  Style,
  Image as EpubImage,
  h,
} from "@epubook/core";
import type { BlockModel, ChannelRef } from "@arena-epub/shared";
import { ArenaClient } from "@arena-epub/arena-client";
import { normalizeBlocks, createChannelRef } from "@arena-epub/normalizer";
import { AssetDownloader } from "@arena-epub/assets";
import {
  composeSpreads,
  composeSection,
  renderSection,
  renderTitlePage,
  getAttentionStyles,
  getTitlePageStyles,
  type AttentionBook,
  type Section,
} from "@arena-epub/attention-schema";

export type AttentionBuildOptions = {
  title: string;
  subtitle?: string;
  channels: string[];
  outDir: string;
  noCache?: boolean;
  cacheDir?: string;
  language?: string;
};

/**
 * Build an ATTENTION!-style EPUB
 */
export async function buildAttentionEdition(
  options: AttentionBuildOptions
): Promise<string> {
  console.log("\n╔═══════════════════════════════════════════════════════════════╗");
  console.log("║                    ATTENTION! Builder                         ║");
  console.log("╚═══════════════════════════════════════════════════════════════╝\n");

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
  const sections: Section[] = [];
  const allBlocks: BlockModel[] = [];

  for (const slug of options.channels) {
    console.log(`◆ Fetching channel: ${slug}`);

    const channel = await arenaClient.getChannel(slug);
    const channelRef = createChannelRef(channel);

    // Get all blocks
    const rawBlocks = await arenaClient.getAllChannelBlocks(slug);
    console.log(`  └─ Found ${rawBlocks.length} blocks`);

    // Normalize blocks
    const normalized = normalizeBlocks(rawBlocks, channelRef);
    allBlocks.push(...normalized);

    // Compose into section
    const section = composeSection(channel.title, normalized);
    sections.push(section);

    console.log(`  └─ Composed ${section.spreads.length} spreads`);
  }

  if (allBlocks.length === 0) {
    throw new Error("No blocks found in channels");
  }

  // Download assets
  console.log("\n◆ Downloading assets...");
  const assets = await assetDownloader.downloadBlockAssets(allBlocks);
  console.log(`  └─ Downloaded ${assets.length} assets`);

  // Build a URL → contentRef lookup map (includes both image blocks and link blocks with previews)
  const urlToContentRef = new Map<string, string>();
  for (const block of allBlocks) {
    if (block.image?.url) {
      const contentRef = assetDownloader.getAssetContentRef(block.image.url);
      if (contentRef) {
        urlToContentRef.set(block.image.url, contentRef);
      }
    }
  }

  // Update image URLs in sections to use local paths
  let updatedCount = 0;
  for (const section of sections) {
    for (const spread of section.spreads) {
      for (const img of spread.images) {
        const contentRef = urlToContentRef.get(img.image.url);
        if (contentRef) {
          img.image.url = contentRef;
          updatedCount++;
        } else {
          console.warn(`[build] No asset found for image: ${img.image.url.slice(0, 60)}...`);
        }
      }
    }
  }
  console.log(`  └─ Mapped ${updatedCount} image URLs to local assets`);

  // Build book model
  const book: AttentionBook = {
    title: options.title,
    subtitle: options.subtitle,
    authors: [],
    language: options.language ?? "en",
    sections,
  };

  // Build EPUB
  console.log("\n◆ Building EPUB...");

  const epub = new Epub({
    title: book.title,
    description: book.subtitle,
    language: book.language,
  });

  // Add styles
  const mainCss = getAttentionStyles() + getTitlePageStyles();
  const mainStyle = new Style("styles/attention.css", mainCss);
  epub.item(mainStyle);

  // Add assets
  for (const asset of assets) {
    const mediaType = asset.mediaType as
      | "image/jpeg"
      | "image/png"
      | "image/gif"
      | "image/webp"
      | "image/svg+xml";
    const imageItem = new EpubImage(asset.href, mediaType, asset.data);
    epub.item(imageItem);
  }

  // Build pages
  const pages: XHTML[] = [];

  // Title page
  const titleXhtml = new XHTMLBuilder("text/title.xhtml")
    .language(book.language)
    .title(book.title)
    .style(mainStyle)
    .body(h("div", { html: renderTitlePage(book) }))
    .build();
  pages.push(titleXhtml);
  epub.item(titleXhtml);

  // Section pages
  for (let i = 0; i < book.sections.length; i++) {
    const section = book.sections[i];
    if (!section) continue;

    const sectionXhtml = new XHTMLBuilder(`text/section-${i + 1}.xhtml`)
      .language(book.language)
      .title(section.title)
      .style(mainStyle)
      .body(h("div", { html: renderSection(section) }))
      .build();
    pages.push(sectionXhtml);
    epub.item(sectionXhtml);
  }

  // Table of contents
  const navItems = pages.map((page) => ({
    title: page.title(),
    page,
  }));
  epub.toc(navItems);

  // Spine
  epub.spine(...pages);

  // Ensure output directory
  const outDir = options.outDir;
  await Bun.write(join(outDir, ".gitkeep"), "");

  // Write EPUB
  const filename = options.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const epubPath = join(outDir, `${filename}.epub`);

  await epub.writeFile(epubPath);

  console.log(`\n✓ EPUB created: ${epubPath}`);
  console.log(`  └─ ${book.sections.length} sections`);
  console.log(`  └─ ${book.sections.reduce((sum, s) => sum + s.spreads.length, 0)} spreads`);
  console.log(`  └─ ${assets.length} images\n`);

  return epubPath;
}

