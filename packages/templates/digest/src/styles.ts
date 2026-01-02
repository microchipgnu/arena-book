/**
 * Digest Template Styles
 *
 * Clean, readable styles for the digest/monthly template.
 * Emphasizes readability and content hierarchy.
 */

export function getDigestStyles(): string {
  return `/* Are.na Digest EPUB Styles */

/* ══════════════════════════════════════════════════════════════════
   BASE
   ══════════════════════════════════════════════════════════════════ */

:root {
  --text-primary: #333333;
  --text-secondary: #555555;
  --text-muted: #888888;
  --bg-primary: #ffffff;
  --bg-secondary: #f4f4f4;
  --accent: #0066cc;
  --border: #cccccc;
  
  --font-serif: Georgia, 'Times New Roman', serif;
  --font-mono: 'Courier New', Courier, monospace;
  
  --space-sm: 0.5em;
  --space-md: 1em;
  --space-lg: 2em;
}

body {
  font-family: var(--font-serif);
  line-height: 1.6;
  margin: var(--space-md);
  color: var(--text-primary);
  background: var(--bg-primary);
}

/* ══════════════════════════════════════════════════════════════════
   HEADINGS
   ══════════════════════════════════════════════════════════════════ */

h1 {
  font-size: 1.8em;
  margin-bottom: var(--space-md);
  border-bottom: 1px solid var(--border);
  padding-bottom: var(--space-sm);
}

h2 {
  font-size: 1.3em;
  margin-top: 1.5em;
  margin-bottom: var(--space-sm);
}

/* ══════════════════════════════════════════════════════════════════
   BLOCKS
   ══════════════════════════════════════════════════════════════════ */

.block {
  margin-bottom: var(--space-lg);
  padding-bottom: var(--space-md);
  border-bottom: 1px dotted #ddd;
}

.block:last-child {
  border-bottom: none;
}

/* ══════════════════════════════════════════════════════════════════
   IMAGES
   ══════════════════════════════════════════════════════════════════ */

figure {
  margin: var(--space-md) 0;
  text-align: center;
}

figure img {
  max-width: 100%;
  height: auto;
}

figcaption {
  font-size: 0.9em;
  color: var(--text-secondary);
  font-style: italic;
  margin-top: var(--space-sm);
}

/* ══════════════════════════════════════════════════════════════════
   SOURCE & META
   ══════════════════════════════════════════════════════════════════ */

.source {
  font-size: 0.8em;
  color: var(--text-muted);
  margin-top: var(--space-md);
}

.source a {
  color: var(--text-muted);
}

.description {
  color: var(--text-secondary);
  font-style: italic;
}

/* ══════════════════════════════════════════════════════════════════
   LINKS
   ══════════════════════════════════════════════════════════════════ */

.link a {
  word-wrap: break-word;
}

a {
  color: var(--accent);
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

/* ══════════════════════════════════════════════════════════════════
   QUOTES & CODE
   ══════════════════════════════════════════════════════════════════ */

blockquote {
  margin: var(--space-md) 0;
  padding-left: var(--space-md);
  border-left: 3px solid var(--border);
  color: var(--text-secondary);
}

code {
  font-family: var(--font-mono);
  background: var(--bg-secondary);
  padding: 0.2em 0.4em;
}

pre {
  background: var(--bg-secondary);
  padding: var(--space-md);
  overflow-x: auto;
  font-size: 0.9em;
}

/* ══════════════════════════════════════════════════════════════════
   TITLE PAGE
   ══════════════════════════════════════════════════════════════════ */

.title-page {
  text-align: center;
  padding-top: 30%;
}

.title-page h1 {
  font-size: 2em;
  border: none;
}

.title-page .subtitle {
  font-size: 1.2em;
  color: var(--text-secondary);
  margin-top: var(--space-md);
}

.title-page .authors {
  font-size: 0.9em;
  color: var(--text-muted);
  margin-top: var(--space-lg);
}

/* ══════════════════════════════════════════════════════════════════
   CREDITS PAGE
   ══════════════════════════════════════════════════════════════════ */

.credits-page {
  margin-top: var(--space-lg);
}

.credits-page h1 {
  font-size: 1.5em;
}

.credits-page p {
  margin: var(--space-sm) 0;
}
`;
}

