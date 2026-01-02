import sanitizeHtml from "sanitize-html";

/**
 * Allowed HTML tags for EPUB content
 */
const ALLOWED_TAGS = [
  "p",
  "br",
  "em",
  "i",
  "strong",
  "b",
  "a",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "figure",
  "figcaption",
  "img",
  "span",
  "div",
  "section",
];

/**
 * Allowed attributes for HTML tags
 */
const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  a: ["href", "title"],
  img: ["src", "alt", "title"],
  "*": ["class", "id"],
};

/**
 * Sanitize HTML content for EPUB compatibility
 * - Removes scripts, iframes, and other unsafe elements
 * - Keeps only allowed tags and attributes
 * - Ensures valid XHTML output
 */
export function sanitizeForEpub(html: string): string {
  if (!html) return "";

  const clean = sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    // Transform tags if needed
    transformTags: {
      // Ensure all tags are lowercase for XHTML
      "*": (tagName, attribs) => ({
        tagName: tagName.toLowerCase(),
        attribs,
      }),
    },
    // Remove empty tags
    exclusiveFilter: (frame) => {
      // Keep img and br even if empty
      if (frame.tag === "img" || frame.tag === "br") return false;
      // Remove other empty tags
      return !frame.text?.trim() && !frame.mediaChildren;
    },
  });

  // Additional XHTML fixes
  return toXhtml(clean);
}

/**
 * Convert HTML to valid XHTML
 * - Self-close void elements
 * - Ensure proper attribute quoting
 */
function toXhtml(html: string): string {
  // Self-close void elements (br, img, hr, etc.)
  const selfClosingTags = ["br", "hr", "img", "meta", "link", "input"];

  let xhtml = html;

  for (const tag of selfClosingTags) {
    // Match tags that aren't self-closed
    const pattern = new RegExp(`<${tag}([^>]*?)(?<!/)>`, "gi");
    xhtml = xhtml.replace(pattern, `<${tag}$1/>`);
  }

  // Normalize whitespace (but preserve intentional line breaks)
  xhtml = xhtml.replace(/\s+/g, " ").trim();

  return xhtml;
}

/**
 * Escape text content for XML
 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Wrap content in a paragraph if it doesn't already have block-level elements
 */
export function ensureBlockElement(html: string): string {
  if (!html) return "";

  const trimmed = html.trim();

  // Check if content already starts with a block element
  const blockElements = [
    "p",
    "div",
    "section",
    "article",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "blockquote",
    "pre",
    "figure",
  ];
  const startsWithBlock = blockElements.some((tag) =>
    trimmed.toLowerCase().startsWith(`<${tag}`)
  );

  if (startsWithBlock) {
    return trimmed;
  }

  return `<p>${trimmed}</p>`;
}

