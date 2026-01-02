/**
 * @arena-epub/renderer
 *
 * DEPRECATED: This package is deprecated for template-specific rendering.
 * Use @arena-epub/template-digest for digest-style rendering.
 *
 * This module re-exports from the new template package for backwards compatibility,
 * plus the sanitize utilities which remain useful as shared utilities.
 */

// Sanitize utilities (still useful as shared)
export { sanitizeForEpub, escapeXml, ensureBlockElement } from "./sanitize.ts";

// Re-export from digest template for backwards compatibility
export {
  renderBlock,
  renderChapter,
  renderTitlePage,
  renderCreditsPage,
  getDigestStyles as getDefaultStyles,
} from "@arena-epub/template-digest";

// Legacy function signature wrapper
import type { BlockModel, ChapterModel, ChannelRef } from "@arena-epub/shared";
import { renderChapter as _renderChapter } from "@arena-epub/template-digest";

/**
 * @deprecated Use @arena-epub/template-digest instead
 */
export function renderChapters(
  channelBlocks: Map<ChannelRef, BlockModel[]>
): ChapterModel[] {
  const chapters: ChapterModel[] = [];

  for (const [channel, blocks] of channelBlocks) {
    if (blocks.length > 0) {
      const xhtml = _renderChapter(channel, blocks);
      chapters.push({
        id: `chapter-${channel.slug}`,
        title: channel.title,
        xhtml,
      });
    }
  }

  return chapters;
}
