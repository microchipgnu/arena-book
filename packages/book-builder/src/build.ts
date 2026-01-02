import {
  Epub,
  XHTML,
  XHTMLBuilder,
  Style,
  Image as EpubImage,
  h,
} from "@epubook/core";
import type { BookModel, ChapterModel } from "@arena-epub/shared";

/**
 * Build an EPUB file from a BookModel using @epubook/core directly
 * This gives us full control over the XHTML content
 */
export async function buildEpub(
  book: BookModel,
  outputPath: string
): Promise<void> {
  console.log(`[book-builder] Creating EPUB: ${book.title}`);

  // Create the epub with metadata
  const epub = new Epub({
    title: book.title,
    description: book.description,
    language: book.language,
    creator: book.authors[0] ? { name: book.authors[0] } : undefined,
  });

  // Add CSS styles (paths are relative to OEBPS, no prefix needed)
  const mainStyle = new Style("styles/main.css", book.css);
  epub.item(mainStyle);

  // Add assets (images) - paths are relative to OEBPS
  for (const asset of book.assets) {
    console.log(`[book-builder] Adding asset: ${asset.href}`);
    const mediaType = asset.mediaType as
      | "image/jpeg"
      | "image/png"
      | "image/gif"
      | "image/webp"
      | "image/svg+xml";
    const imageItem = new EpubImage(asset.href, mediaType, asset.data);
    epub.item(imageItem);
  }

  // Build chapters as XHTML pages
  const pages: XHTML[] = [];

  for (let i = 0; i < book.chapters.length; i++) {
    const chapter = book.chapters[i];
    if (!chapter) continue;

    console.log(`[book-builder] Adding chapter: ${chapter.title}`);

    // Build XHTML using XHTMLBuilder with raw HTML content
    // Paths are relative to OEBPS, no prefix needed
    const xhtml = new XHTMLBuilder(`text/chapter-${i + 1}.xhtml`)
      .language(book.language)
      .title(chapter.title)
      .style(mainStyle)
      .body(
        // Use the html attribute to inject raw HTML content
        h("div", { html: chapter.xhtml })
      )
      .build();

    pages.push(xhtml);
    epub.item(xhtml);
  }

  // Generate table of contents
  const navItems = pages.map((page) => ({
    title: page.title(),
    page,
  }));
  epub.toc(navItems);

  // Set spine order
  epub.spine(...pages);

  // Write the EPUB file
  console.log(`[book-builder] Writing to: ${outputPath}`);
  await epub.writeFile(outputPath);

  console.log(`[book-builder] EPUB created successfully!`);
}

/**
 * Create a simple title page chapter
 */
export function createTitlePage(
  title: string,
  subtitle: string,
  authors: string[]
): ChapterModel {
  const authorsHtml =
    authors.length > 0 ? `<p class="authors">By ${authors.join(", ")}</p>` : "";

  const xhtml = `<div class="title-page" style="text-align: center; padding-top: 30%;">
    <h1 style="font-size: 2em; border: none;">${title}</h1>
    <p class="subtitle" style="font-size: 1.2em; color: #666; margin-top: 1em;">${subtitle}</p>
    ${authorsHtml}
  </div>`;

  return {
    id: "title-page",
    title: "Title Page",
    xhtml,
  };
}

/**
 * Create a credits/about page
 */
export function createCreditsPage(
  month: string,
  channelCount: number,
  blockCount: number
): ChapterModel {
  const xhtml = `<div>
  <h1>About This Edition</h1>
  <section>
    <p>This EPUB was generated from Are.na channels for the month of <strong>${month}</strong>.</p>
    <p>It contains content from <strong>${channelCount}</strong> channel(s) with a total of <strong>${blockCount}</strong> blocks.</p>
    <p>Generated with Arena EPUB Builder.</p>
    <p>All content belongs to its respective creators. Visit <a href="https://www.are.na">Are.na</a> to explore more.</p>
  </section>
</div>`;

  return {
    id: "credits",
    title: "About This Edition",
    xhtml,
  };
}
