/**
 * Digest Template Renderer
 *
 * Renders blocks to XHTML for the digest/monthly template style.
 * Simple, readable layout with each block as a distinct section.
 */

import type { BlockModel, ChannelRef } from "@arena-epub/shared";

/**
 * Escape XML special characters
 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitize HTML for EPUB (basic sanitization)
 */
export function sanitizeForEpub(html: string): string {
  // Remove script tags
  let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  // Remove style tags
  sanitized = sanitized.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");
  // Remove on* event handlers
  sanitized = sanitized.replace(/\s+on\w+="[^"]*"/gi, "");
  sanitized = sanitized.replace(/\s+on\w+='[^']*'/gi, "");
  return sanitized;
}

/**
 * Ensure content is wrapped in a block element
 */
export function ensureBlockElement(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) return "";
  
  // Check if already starts with a block element
  const blockElements = /^<(div|p|h[1-6]|ul|ol|blockquote|pre|table|section|article|aside|header|footer|figure)/i;
  if (blockElements.test(trimmed)) {
    return trimmed;
  }
  
  return `<p>${trimmed}</p>`;
}

/**
 * Render the source link footer for a block
 */
function renderSourceLink(sourceUrl: string, showSourceLinks: boolean): string {
  if (!showSourceLinks) return "";
  return `<p class="source">Source: <a href="${escapeXml(sourceUrl)}">Are.na</a></p>`;
}

/**
 * Render a text block to XHTML
 */
function renderTextBlock(block: BlockModel, showSourceLinks: boolean): string {
  const parts: string[] = [];

  if (block.title) {
    parts.push(`<h2>${escapeXml(block.title)}</h2>`);
  }

  if (block.html) {
    const sanitized = sanitizeForEpub(block.html);
    parts.push(ensureBlockElement(sanitized));
  }

  parts.push(renderSourceLink(block.sourceUrl, showSourceLinks));

  return `<section class="block block-text">${parts.join("\n")}</section>`;
}

/**
 * Render an image block to XHTML
 */
function renderImageBlock(block: BlockModel, showSourceLinks: boolean): string {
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

  parts.push(renderSourceLink(block.sourceUrl, showSourceLinks));

  return `<section class="block block-image">${parts.join("\n")}</section>`;
}

/**
 * Render a link block to XHTML
 */
function renderLinkBlock(block: BlockModel, showSourceLinks: boolean): string {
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

  parts.push(renderSourceLink(block.sourceUrl, showSourceLinks));

  return `<section class="block block-link">${parts.join("\n")}</section>`;
}

/**
 * Render an attachment block to XHTML
 */
function renderAttachmentBlock(block: BlockModel, showSourceLinks: boolean): string {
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

  parts.push(renderSourceLink(block.sourceUrl, showSourceLinks));

  return `<section class="block block-attachment">${parts.join("\n")}</section>`;
}

/**
 * Render a channel reference block to XHTML
 */
function renderChannelBlock(block: BlockModel, showSourceLinks: boolean): string {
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

  parts.push(renderSourceLink(block.sourceUrl, showSourceLinks));

  return `<section class="block block-channel">${parts.join("\n")}</section>`;
}

/**
 * Render a single block to XHTML based on its kind
 */
export function renderBlock(block: BlockModel, showSourceLinks = true): string {
  switch (block.kind) {
    case "text":
      return renderTextBlock(block, showSourceLinks);
    case "image":
      return renderImageBlock(block, showSourceLinks);
    case "link":
      return renderLinkBlock(block, showSourceLinks);
    case "attachment":
      return renderAttachmentBlock(block, showSourceLinks);
    case "channel":
      return renderChannelBlock(block, showSourceLinks);
    default:
      return renderTextBlock(block, showSourceLinks);
  }
}

/**
 * Render a complete chapter (one channel's blocks) to HTML content
 */
export function renderChapter(
  channel: ChannelRef,
  blocks: BlockModel[],
  showSourceLinks = true
): string {
  const renderedBlocks = blocks
    .map((block) => renderBlock(block, showSourceLinks))
    .join("\n\n");

  return `<h1>${escapeXml(channel.title)}</h1>
${renderedBlocks}`;
}

/**
 * Render a title page for digest
 */
export function renderTitlePage(
  title: string,
  subtitle: string,
  authors: string[]
): string {
  const authorsHtml =
    authors.length > 0 ? `<p class="authors">By ${authors.join(", ")}</p>` : "";

  return `<div class="title-page">
    <h1>${escapeXml(title)}</h1>
    <p class="subtitle">${escapeXml(subtitle)}</p>
    ${authorsHtml}
  </div>`;
}

/**
 * Render a credits/about page
 */
export function renderCreditsPage(
  month: string,
  channelCount: number,
  blockCount: number
): string {
  return `<div class="credits-page">
  <h1>About This Edition</h1>
  <section>
    <p>This EPUB was generated from Are.na channels for the month of <strong>${escapeXml(month)}</strong>.</p>
    <p>It contains content from <strong>${channelCount}</strong> channel(s) with a total of <strong>${blockCount}</strong> blocks.</p>
    <p>Generated with Arena EPUB Builder.</p>
    <p>All content belongs to its respective creators. Visit <a href="https://www.are.na">Are.na</a> to explore more.</p>
  </section>
</div>`;
}

