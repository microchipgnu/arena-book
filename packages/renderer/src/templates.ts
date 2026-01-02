import type { BlockModel, ChapterModel, ChannelRef } from "@arena-epub/shared";
import { sanitizeForEpub, escapeXml, ensureBlockElement } from "./sanitize.ts";

/**
 * Render a text block to XHTML
 */
function renderTextBlock(block: BlockModel): string {
  const parts: string[] = [];

  if (block.title) {
    parts.push(`<h2>${escapeXml(block.title)}</h2>`);
  }

  if (block.html) {
    const sanitized = sanitizeForEpub(block.html);
    parts.push(ensureBlockElement(sanitized));
  }

  parts.push(renderSourceLink(block.sourceUrl));

  return `<section class="block block-text">${parts.join("\n")}</section>`;
}

/**
 * Render an image block to XHTML
 * Note: Image URL will be replaced by asset pipeline with local href
 */
function renderImageBlock(block: BlockModel): string {
  const parts: string[] = [];

  if (block.title) {
    parts.push(`<h2>${escapeXml(block.title)}</h2>`);
  }

  if (block.image) {
    const alt = block.image.caption
      ? escapeXml(block.image.caption)
      : "Image from Are.na";
    const imgTag = `<img src="${escapeXml(block.image.url)}" alt="${alt}"/>`;

    if (block.image.caption) {
      parts.push(
        `<figure>${imgTag}<figcaption>${escapeXml(block.image.caption)}</figcaption></figure>`
      );
    } else {
      parts.push(`<figure>${imgTag}</figure>`);
    }
  }

  if (block.description) {
    parts.push(`<p class="description">${escapeXml(block.description)}</p>`);
  }

  parts.push(renderSourceLink(block.sourceUrl));

  return `<section class="block block-image">${parts.join("\n")}</section>`;
}

/**
 * Render a link block to XHTML
 */
function renderLinkBlock(block: BlockModel): string {
  const parts: string[] = [];

  if (block.title) {
    parts.push(`<h2>${escapeXml(block.title)}</h2>`);
  }

  if (block.linkUrl) {
    parts.push(
      `<p class="link"><a href="${escapeXml(block.linkUrl)}">${escapeXml(block.linkUrl)}</a></p>`
    );
  }

  if (block.description) {
    const sanitized = sanitizeForEpub(block.description);
    parts.push(`<div class="description">${ensureBlockElement(sanitized)}</div>`);
  }

  if (block.html) {
    const sanitized = sanitizeForEpub(block.html);
    parts.push(ensureBlockElement(sanitized));
  }

  parts.push(renderSourceLink(block.sourceUrl));

  return `<section class="block block-link">${parts.join("\n")}</section>`;
}

/**
 * Render an attachment block to XHTML
 */
function renderAttachmentBlock(block: BlockModel): string {
  const parts: string[] = [];

  if (block.title) {
    parts.push(`<h2>${escapeXml(block.title)}</h2>`);
  }

  if (block.attachment) {
    const filename = block.attachment.filename || "Download";
    parts.push(
      `<p class="attachment"><a href="${escapeXml(block.attachment.url)}">${escapeXml(filename)}</a></p>`
    );
    if (block.attachment.mime) {
      parts.push(
        `<p class="mime-type">(${escapeXml(block.attachment.mime)})</p>`
      );
    }
  }

  if (block.description) {
    parts.push(`<p class="description">${escapeXml(block.description)}</p>`);
  }

  parts.push(renderSourceLink(block.sourceUrl));

  return `<section class="block block-attachment">${parts.join("\n")}</section>`;
}

/**
 * Render a channel reference block to XHTML
 */
function renderChannelBlock(block: BlockModel): string {
  const parts: string[] = [];

  if (block.title) {
    parts.push(`<h2>${escapeXml(block.title)}</h2>`);
  }

  if (block.html) {
    const sanitized = sanitizeForEpub(block.html);
    parts.push(ensureBlockElement(sanitized));
  }

  if (block.description) {
    parts.push(`<p class="description">${escapeXml(block.description)}</p>`);
  }

  parts.push(renderSourceLink(block.sourceUrl));

  return `<section class="block block-channel">${parts.join("\n")}</section>`;
}

/**
 * Render the source link footer for a block
 */
function renderSourceLink(sourceUrl: string): string {
  return `<p class="source">Source: <a href="${escapeXml(sourceUrl)}">Are.na</a></p>`;
}

/**
 * Render a single block to XHTML based on its kind
 */
export function renderBlock(block: BlockModel): string {
  switch (block.kind) {
    case "text":
      return renderTextBlock(block);
    case "image":
      return renderImageBlock(block);
    case "link":
      return renderLinkBlock(block);
    case "attachment":
      return renderAttachmentBlock(block);
    case "channel":
      return renderChannelBlock(block);
    default:
      // Fallback for unknown types
      return renderTextBlock(block);
  }
}

/**
 * Render a complete chapter (one channel's blocks) to HTML content
 * Note: epubook handles the XHTML document wrapper, so we only output body content
 */
export function renderChapter(
  channel: ChannelRef,
  blocks: BlockModel[]
): ChapterModel {
  const renderedBlocks = blocks.map(renderBlock).join("\n\n");

  // Only output body content - epubook wraps this in a full XHTML document
  const xhtml = `<h1>${escapeXml(channel.title)}</h1>
${renderedBlocks}`;

  return {
    id: `chapter-${channel.slug}`,
    title: channel.title,
    xhtml,
  };
}

/**
 * Render multiple channels as chapters
 */
export function renderChapters(
  channelBlocks: Map<ChannelRef, BlockModel[]>
): ChapterModel[] {
  const chapters: ChapterModel[] = [];

  for (const [channel, blocks] of channelBlocks) {
    if (blocks.length > 0) {
      chapters.push(renderChapter(channel, blocks));
    }
  }

  return chapters;
}

/**
 * Default CSS styles for the EPUB
 */
export function getDefaultStyles(): string {
  return `/* Are.na EPUB Styles */

body {
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.6;
  margin: 1em;
  color: #333;
}

h1 {
  font-size: 1.8em;
  margin-bottom: 1em;
  border-bottom: 1px solid #ccc;
  padding-bottom: 0.5em;
}

h2 {
  font-size: 1.3em;
  margin-top: 1.5em;
  margin-bottom: 0.5em;
}

.block {
  margin-bottom: 2em;
  padding-bottom: 1em;
  border-bottom: 1px dotted #ddd;
}

.block:last-child {
  border-bottom: none;
}

figure {
  margin: 1em 0;
  text-align: center;
}

figure img {
  max-width: 100%;
  height: auto;
}

figcaption {
  font-size: 0.9em;
  color: #666;
  font-style: italic;
  margin-top: 0.5em;
}

.source {
  font-size: 0.8em;
  color: #888;
  margin-top: 1em;
}

.source a {
  color: #888;
}

.description {
  color: #555;
  font-style: italic;
}

.link a {
  word-wrap: break-word;
}

blockquote {
  margin: 1em 0;
  padding-left: 1em;
  border-left: 3px solid #ccc;
  color: #555;
}

code {
  font-family: "Courier New", Courier, monospace;
  background: #f4f4f4;
  padding: 0.2em 0.4em;
}

pre {
  background: #f4f4f4;
  padding: 1em;
  overflow-x: auto;
  font-size: 0.9em;
}

a {
  color: #0066cc;
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}
`;
}

