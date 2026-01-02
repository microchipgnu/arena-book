/**
 * ATTENTION! Template Implementation
 *
 * Implements the Template interface for creating ATTENTION!-style books.
 * Text is signal, not explanation.
 */

import type { BlockModel } from "@arena-epub/shared";
import type {
  Template,
  TemplateContext,
  BookContent,
  BookSection,
  RenderedPage,
} from "@arena-epub/template-core";
import type { AttentionBuildOptions, AttentionSection, AttentionBook } from "./types.ts";
import { composeSection, resetIdCounters } from "./composer.ts";
import { renderSection, renderTitlePage as renderAttentionTitlePage } from "./renderer.ts";
import { getAttentionStyles } from "./styles.ts";

/**
 * ATTENTION! Template
 *
 * Creates visually-driven, editorial-style books from Are.na content.
 * Emphasizes images with minimal, role-constrained text.
 */
export const attentionTemplate: Template<AttentionBuildOptions> = {
  name: "attention",
  description: "ATTENTION!-style editorial books with image-dominant layouts and role-based text",

  compose(context: TemplateContext, options: AttentionBuildOptions): BookContent {
    // Reset ID counters for consistent output
    resetIdCounters();

    const sections: BookSection[] = [];

    for (const [channelRef, blocks] of context.blocksByChannel) {
      // Update image URLs to use local paths
      const updatedBlocks = updateImageUrls(blocks, context.assetUrlMap);

      // Compose into ATTENTION-style section
      const attentionSection = composeSection(channelRef.title, updatedBlocks);

      sections.push({
        id: attentionSection.id,
        title: attentionSection.title,
        channel: channelRef,
        blocks: updatedBlocks,
        metadata: {
          spreads: attentionSection.spreads,
          introduction: attentionSection.introduction,
        },
      });
    }

    return {
      title: options.title,
      subtitle: options.subtitle,
      authors: [],
      language: options.language ?? "en",
      sections,
    };
  },

  render(content: BookContent, context: TemplateContext, options: AttentionBuildOptions): RenderedPage[] {
    const pages: RenderedPage[] = [];
    let pageOrder = 1;

    for (const section of content.sections) {
      // Reconstruct the AttentionSection from metadata
      const attentionSection: AttentionSection = {
        id: section.id,
        title: section.title,
        spreads: (section.metadata?.spreads as AttentionSection["spreads"]) ?? [],
        introduction: section.metadata?.introduction as AttentionSection["introduction"],
      };

      // Update spread image URLs to use local paths
      for (const spread of attentionSection.spreads) {
        for (const img of spread.images) {
          const localPath = context.assetUrlMap.get(img.image.url);
          if (localPath) {
            img.image.url = localPath;
          }
        }
      }

      const sectionXhtml = renderSection(attentionSection);

      pages.push({
        id: `section-${pageOrder}`,
        title: section.title,
        xhtml: sectionXhtml,
        order: pageOrder++,
      });
    }

    return pages;
  },

  getStyles(options: AttentionBuildOptions): string {
    return getAttentionStyles();
  },

  renderTitlePage(content: BookContent, options: AttentionBuildOptions): RenderedPage {
    const book: AttentionBook = {
      title: content.title,
      subtitle: content.subtitle,
      authors: content.authors,
      language: content.language,
      sections: [],
    };

    return {
      id: "title-page",
      title: content.title,
      xhtml: renderAttentionTitlePage(book),
      order: 0,
    };
  },

  validateOptions(options: AttentionBuildOptions): string[] {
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

