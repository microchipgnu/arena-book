/**
 * EPUB Assembly
 *
 * Assembles rendered pages and assets into an EPUB file using @epubook/core.
 */

import {
  Epub,
  XHTML,
  XHTMLBuilder,
  Style,
  Image as EpubImage,
  h,
} from "@epubook/core";
import type { AssetModel } from "@arena-epub/shared";
import type { RenderedPage } from "@arena-epub/template-core";

export type AssembleOptions = {
  title: string;
  subtitle?: string;
  language: string;
  pages: RenderedPage[];
  assets: AssetModel[];
  styles: string;
  outputPath: string;
};

/**
 * Assemble an EPUB from rendered pages and assets
 */
export async function assembleEpub(options: AssembleOptions): Promise<void> {
  const { title, subtitle, language, pages, assets, styles, outputPath } =
    options;

  // Create the epub with metadata
  const epub = new Epub({
    title,
    description: subtitle,
    language,
  });

  // Add CSS styles
  const mainStyle = new Style("styles/main.css", styles);
  epub.item(mainStyle);

  // Add assets (images)
  for (const asset of assets) {
    const mediaType = asset.mediaType as
      | "image/jpeg"
      | "image/png"
      | "image/gif"
      | "image/webp"
      | "image/svg+xml";
    const imageItem = new EpubImage(asset.href, mediaType, asset.data);
    epub.item(imageItem);
  }

  // Build XHTML pages
  const xhtmlPages: XHTML[] = [];

  // Sort pages by order
  const sortedPages = [...pages].sort((a, b) => a.order - b.order);

  for (const page of sortedPages) {
    const xhtml = new XHTMLBuilder(`text/${page.id}.xhtml`)
      .language(language)
      .title(page.title)
      .style(mainStyle)
      .body(h("div", { html: page.xhtml }))
      .build();

    xhtmlPages.push(xhtml);
    epub.item(xhtml);
  }

  // Generate table of contents
  const navItems = xhtmlPages.map((page) => ({
    title: page.title(),
    page,
  }));
  epub.toc(navItems);

  // Set spine order
  epub.spine(...xhtmlPages);

  // Write the EPUB file
  await epub.writeFile(outputPath);
}

