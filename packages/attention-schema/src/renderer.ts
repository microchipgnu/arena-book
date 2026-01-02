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
  Section,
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

  // Different markup based on role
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

  // Different layouts get different structure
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
export function renderSection(section: Section): string {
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
 * ATTENTION!-style CSS
 *
 * Typography:
 * - Grotesk for instructional/labels (JetBrains Mono as fallback)
 * - Serif for editorial/quotes (Georgia)
 *
 * Color:
 * - Near-black text
 * - White/off-white background
 * - Minimal accent
 */
export function getAttentionStyles(): string {
  return `/* ATTENTION! Book Styles */

/* ══════════════════════════════════════════════════════════════════
   FONTS
   ══════════════════════════════════════════════════════════════════ */

@font-face {
  font-family: 'Instrument';
  src: local('JetBrains Mono'), local('SF Mono'), local('Menlo');
  font-weight: normal;
}

/* ══════════════════════════════════════════════════════════════════
   BASE
   ══════════════════════════════════════════════════════════════════ */

:root {
  --text-primary: #0a0a0a;
  --text-secondary: #4a4a4a;
  --text-tertiary: #8a8a8a;
  --bg-primary: #fafafa;
  --bg-secondary: #f0f0f0;
  --accent: #1a1a1a;
  --border: #e0e0e0;
  
  --font-mono: 'JetBrains Mono', 'SF Mono', 'Menlo', 'Consolas', monospace;
  --font-serif: 'Georgia', 'Times New Roman', serif;
  --font-sans: 'Helvetica Neue', 'Arial', sans-serif;
  
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 2rem;
  --space-xl: 4rem;
}

body {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--text-primary);
  background: var(--bg-primary);
  margin: 0;
  padding: var(--space-md);
}

/* ══════════════════════════════════════════════════════════════════
   SPREADS
   ══════════════════════════════════════════════════════════════════ */

.spread {
  margin-bottom: var(--space-xl);
  page-break-inside: avoid;
  break-inside: avoid;
}

.spread-image-dominant .spread-image {
  margin-bottom: var(--space-sm);
}

.spread-image-dominant .spread-text {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.spread-text-dense {
  padding: var(--space-lg);
  background: var(--bg-secondary);
}

.spread-tension {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.spread-tension > * {
  padding: var(--space-md);
  border-left: 2px solid var(--accent);
}

/* ══════════════════════════════════════════════════════════════════
   IMAGES
   ══════════════════════════════════════════════════════════════════ */

figure {
  margin: 0;
  padding: 0;
}

.image-full-bleed {
  margin: 0 calc(-1 * var(--space-md));
  width: calc(100% + 2 * var(--space-md));
}

.image-full-bleed img {
  width: 100%;
  height: auto;
  display: block;
}

.image-contained {
  margin: var(--space-md) 0;
}

.image-contained img {
  max-width: 100%;
  height: auto;
}

.image-thumbnail {
  width: 120px;
}

.image-thumbnail img {
  width: 100%;
  height: auto;
}

/* ══════════════════════════════════════════════════════════════════
   TEXT FRAGMENTS
   ══════════════════════════════════════════════════════════════════ */

/* CAPTION - minimal, functional */
.fragment-caption {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-top: var(--space-xs);
  padding: 0;
  border: none;
}

/* ANNOTATION - marginal note */
.fragment-annotation {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-secondary);
  padding-left: var(--space-md);
  border-left: 1px solid var(--border);
  margin: var(--space-sm) 0;
}

.fragment-annotation p {
  margin: 0;
}

/* FIELD_NOTE - observational */
.fragment-field-note {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  background: var(--bg-secondary);
  padding: var(--space-md);
  margin: var(--space-md) 0;
}

.fragment-field-note .note-marker {
  font-size: 0.65rem;
  font-weight: bold;
  letter-spacing: 0.1em;
  color: var(--text-tertiary);
  margin: 0 0 var(--space-xs) 0;
}

.fragment-field-note p:last-child {
  margin: 0;
}

/* QUOTE - attributed text */
.fragment-quote {
  font-family: var(--font-serif);
  font-size: 1rem;
  font-style: italic;
  padding: var(--space-md) var(--space-lg);
  margin: var(--space-lg) 0;
  border-left: 3px solid var(--accent);
}

.fragment-quote p {
  margin: 0;
}

.fragment-quote cite {
  display: block;
  font-style: normal;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--text-secondary);
  margin-top: var(--space-sm);
}

.fragment-quote cite::before {
  content: "— ";
}

/* DEFINITION - term explanation */
.fragment-definition {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  margin: var(--space-md) 0;
}

.fragment-definition dd {
  margin: 0;
  padding-left: var(--space-md);
}

/* CONTEXT - rare framing */
.fragment-context {
  font-family: var(--font-serif);
  font-size: 0.9rem;
  color: var(--text-secondary);
  padding: var(--space-lg);
  background: var(--bg-secondary);
  margin: var(--space-lg) 0;
}

.fragment-context p {
  margin: 0;
}

/* EXCERPT - quoted material */
.fragment-excerpt {
  font-family: var(--font-serif);
  font-size: 0.85rem;
  font-style: italic;
  color: var(--text-secondary);
  padding: var(--space-sm) var(--space-md);
  margin: var(--space-md) 0;
}

.fragment-excerpt p {
  margin: 0;
}

/* MANIFESTO - opening statement */
.fragment-manifesto {
  font-family: var(--font-sans);
  font-size: 1.1rem;
  line-height: 1.7;
  padding: var(--space-xl) 0;
  max-width: 40em;
}

.fragment-manifesto p {
  margin: 0;
}

/* ══════════════════════════════════════════════════════════════════
   SECTIONS
   ══════════════════════════════════════════════════════════════════ */

.attention-section {
  margin-bottom: var(--space-xl);
}

.section-header h1,
.section-intro h1 {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: normal;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  color: var(--text-tertiary);
  border-bottom: 1px solid var(--border);
  padding-bottom: var(--space-sm);
  margin-bottom: var(--space-lg);
}

.section-intro {
  margin-bottom: var(--space-xl);
}

/* ══════════════════════════════════════════════════════════════════
   COLOPHON
   ══════════════════════════════════════════════════════════════════ */

.colophon {
  margin-top: var(--space-xl);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--border);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--text-tertiary);
}

/* ══════════════════════════════════════════════════════════════════
   EPUB-SPECIFIC
   ══════════════════════════════════════════════════════════════════ */

@media all and (max-width: 600px) {
  body {
    padding: var(--space-sm);
  }
  
  .image-full-bleed {
    margin: 0 calc(-1 * var(--space-sm));
    width: calc(100% + 2 * var(--space-sm));
  }
}

/* Force page breaks for spreads in EPUB */
.spread {
  page-break-after: always;
}

.spread:last-child {
  page-break-after: avoid;
}
`;
}

/**
 * Generate a title page for ATTENTION!-style book
 */
export function renderTitlePage(book: AttentionBook): string {
  const subtitle = book.subtitle ? `<p class="subtitle">${escapeXml(book.subtitle)}</p>` : "";
  const authors = book.authors.length > 0
    ? `<p class="authors">${book.authors.map(escapeXml).join(" · ")}</p>`
    : "";

  return `<div class="title-page">
  <h1 class="title">${escapeXml(book.title)}</h1>
  ${subtitle}
  ${authors}
</div>`;
}

/**
 * Title page styles
 */
export function getTitlePageStyles(): string {
  return `
.title-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: 2rem;
}

.title-page .title {
  font-family: var(--font-mono);
  font-size: 1.2rem;
  font-weight: normal;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  margin: 0 0 1rem 0;
}

.title-page .subtitle {
  font-family: var(--font-serif);
  font-size: 1rem;
  font-style: italic;
  color: var(--text-secondary);
  margin: 0 0 2rem 0;
}

.title-page .authors {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin: 0;
}
`;
}

