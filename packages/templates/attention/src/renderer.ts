/**
 * ATTENTION!-style XHTML Renderer
 *
 * Renders spreads to XHTML with:
 * - Editorial typography (2-3 fonts max)
 * - Role-based text styling
 * - Visual hierarchy
 * - Archival, neutral, slightly cold aesthetic
 */

import type {
  Spread,
  SpreadImage,
  TextFragment,
  TextRole,
  AttentionSection,
  AttentionBook,
} from "./types.ts";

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

/**
 * Get CSS class for a text role
 */
function getRoleClass(role: TextRole): string {
  return `fragment-${role.toLowerCase().replace("_", "-")}`;
}

/**
 * Render a text fragment to XHTML
 */
function renderFragment(fragment: TextFragment): string {
  const roleClass = getRoleClass(fragment.role);
  const escapedBody = escapeXml(fragment.body);

  switch (fragment.role) {
    case "CAPTION":
      return `<figcaption class="${roleClass}">${escapedBody}</figcaption>`;

    case "ANNOTATION":
      return `<aside class="${roleClass}"><p>${escapedBody}</p></aside>`;

    case "QUOTE":
      const attribution = fragment.attribution
        ? `<cite>${escapeXml(fragment.attribution)}</cite>`
        : "";
      return `<blockquote class="${roleClass}"><p>${escapedBody}</p>${attribution}</blockquote>`;

    case "DEFINITION":
      return `<dl class="${roleClass}"><dd>${escapedBody}</dd></dl>`;

    case "FIELD_NOTE":
      return `<div class="${roleClass}"><p class="note-marker">NOTE</p><p>${escapedBody}</p></div>`;

    case "CONTEXT":
      return `<div class="${roleClass}"><p>${escapedBody}</p></div>`;

    case "EXCERPT":
      return `<blockquote class="${roleClass} excerpt"><p>${escapedBody}</p></blockquote>`;

    case "MANIFESTO":
      return `<section class="${roleClass}"><p>${escapedBody}</p></section>`;

    default:
      return `<p class="${roleClass}">${escapedBody}</p>`;
  }
}

/**
 * Render an image to XHTML
 */
function renderImage(image: SpreadImage): string {
  const displayClass = `image-${image.display.toLowerCase().replace("_", "-")}`;
  const url = image.image.url;
  const alt = image.image.caption ? escapeXml(image.image.caption) : "Image";

  return `<figure class="${displayClass}">
  <img src="${escapeXml(url)}" alt="${alt}" />
</figure>`;
}

/**
 * Render a spread to XHTML
 */
export function renderSpread(spread: Spread): string {
  const layoutClass = `spread-${spread.layout.toLowerCase().replace("_", "-")}`;

  const imagesHtml = spread.images.map(renderImage).join("\n");
  const fragmentsHtml = spread.fragments.map(renderFragment).join("\n");

  switch (spread.layout) {
    case "IMAGE_DOMINANT":
      return `<article class="spread ${layoutClass}" id="${spread.id}">
  <div class="spread-image">
${imagesHtml}
  </div>
  <div class="spread-text">
${fragmentsHtml}
  </div>
</article>`;

    case "TEXT_DENSE":
      return `<article class="spread ${layoutClass}" id="${spread.id}">
  <div class="spread-text dense">
${fragmentsHtml}
  </div>
</article>`;

    case "TENSION":
      return `<article class="spread ${layoutClass}" id="${spread.id}">
  <div class="spread-tension">
${fragmentsHtml}
  </div>
</article>`;

    case "DIAGRAM":
      return `<article class="spread ${layoutClass}" id="${spread.id}">
  <div class="spread-diagram">
${imagesHtml}
${fragmentsHtml}
  </div>
</article>`;

    default:
      return `<article class="spread" id="${spread.id}">
${imagesHtml}
${fragmentsHtml}
</article>`;
  }
}

/**
 * Render a section to XHTML
 */
export function renderSection(section: AttentionSection): string {
  const introHtml = section.introduction
    ? `<header class="section-intro">
  <h1>${escapeXml(section.title)}</h1>
  ${renderFragment(section.introduction)}
</header>`
    : `<header class="section-header"><h1>${escapeXml(section.title)}</h1></header>`;

  const spreadsHtml = section.spreads.map(renderSpread).join("\n\n");

  return `<section class="attention-section" id="${section.id}">
${introHtml}
${spreadsHtml}
</section>`;
}

/**
 * Render the complete book body content
 */
export function renderBookContent(book: AttentionBook): string {
  const sectionsHtml = book.sections.map(renderSection).join("\n\n");

  const colophonHtml = book.colophon
    ? `<footer class="colophon">${renderFragment(book.colophon)}</footer>`
    : "";

  return `${sectionsHtml}
${colophonHtml}`;
}

/**
 * Generate a title page for ATTENTION!-style book
 */
export function renderTitlePage(book: AttentionBook): string {
  const subtitle = book.subtitle
    ? `<p class="subtitle">${escapeXml(book.subtitle)}</p>`
    : "";
  const authors =
    book.authors.length > 0
      ? `<p class="authors">${book.authors.map(escapeXml).join(" · ")}</p>`
      : "";

  return `<div class="title-page">
  <h1 class="title">${escapeXml(book.title)}</h1>
  ${subtitle}
  ${authors}
</div>`;
}

