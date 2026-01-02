/**
 * Digest Template Implementation
 *
 * Implements the Template interface for creating digest-style books.
 * Simple chapter-based layout where each channel becomes a chapter.
 */

import type { BlockModel, ChannelRef } from "@arena-epub/shared";
import type {
  Template,
  TemplateContext,
  BookContent,
  BookSection,
  RenderedPage,
} from "@arena-epub/template-core";
import type { DigestBuildOptions } from "./types.ts";
import {
  renderChapter,
  renderTitlePage as renderDigestTitlePage,
  renderCreditsPage,
} from "./renderer.ts";
import { getDigestStyles } from "./styles.ts";

/**
 * Digest Template
 *
 * Creates simple, readable books from Are.na content.
 * Each channel becomes a chapter with blocks rendered in sequence.
 */
export const digestTemplate: Template<DigestBuildOptions> = {
  name: "digest",
  description: "Monthly digest-style books with chapter-based layout",

  compose(context: TemplateContext, options: DigestBuildOptions): BookContent {
    const sections: BookSection[] = [];

    for (const [channelRef, blocks] of context.blocksByChannel) {
      // Update image URLs to use local paths
      const updatedBlocks = updateImageUrls(blocks, context.assetUrlMap);

      sections.push({
        id: `chapter-${channelRef.slug}`,
        title: channelRef.title,
        channel: channelRef,
        blocks: updatedBlocks,
      });
    }

    const subtitle = options.month
      ? `${options.month}`
      : options.subtitle ?? "A curated collection from Are.na";

    return {
      title: options.title,
      subtitle,
      authors: [],
      language: options.language ?? "en",
      sections,
    };
  },

  render(content: BookContent, context: TemplateContext, options: DigestBuildOptions): RenderedPage[] {
    const pages: RenderedPage[] = [];
    let pageOrder = 1;
    const showSourceLinks = options.showSourceLinks ?? true;

    for (const section of content.sections) {
      if (!section.channel || section.blocks.length === 0) continue;

      const chapterXhtml = renderChapter(
        section.channel,
        section.blocks,
        showSourceLinks
      );

      pages.push({
        id: `chapter-${section.channel.slug}`,
        title: section.title,
        xhtml: chapterXhtml,
        order: pageOrder++,
      });
    }

    // Add credits page at the end
    const totalBlocks = content.sections.reduce(
      (sum, s) => sum + s.blocks.length,
      0
    );
    const creditsXhtml = renderCreditsPage(
      options.month ?? "current",
      content.sections.length,
      totalBlocks
    );

    pages.push({
      id: "credits",
      title: "About This Edition",
      xhtml: creditsXhtml,
      order: pageOrder++,
    });

    return pages;
  },

  getStyles(options: DigestBuildOptions): string {
    return getDigestStyles();
  },

  renderTitlePage(content: BookContent, options: DigestBuildOptions): RenderedPage {
    const titleXhtml = renderDigestTitlePage(
      content.title,
      content.subtitle ?? "",
      content.authors
    );

    return {
      id: "title-page",
      title: content.title,
      xhtml: titleXhtml,
      order: 0,
    };
  },

  validateOptions(options: DigestBuildOptions): string[] {
    const errors: string[] = [];

    if (!options.title) {
      errors.push("Title is required");
    }

    if (!options.channels || options.channels.length === 0) {
      errors.push("At least one channel is required");
    }

    return errors;
  },
};

/**
 * Update image URLs in blocks to use local asset paths
 */
function updateImageUrls(
  blocks: BlockModel[],
  assetUrlMap: Map<string, string>
): BlockModel[] {
  return blocks.map((block) => {
    if (block.image?.url) {
      const localPath = assetUrlMap.get(block.image.url);
      if (localPath) {
        return {
          ...block,
          image: {
            ...block.image,
            url: localPath,
          },
        };
      }
    }
    return block;
  });
}

