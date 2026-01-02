/**
 * Shared type definitions for the Arena EPUB builder
 */

// Block kinds from Are.na
export type BlockKind = "text" | "image" | "link" | "attachment" | "channel";

// Selection modes for building an edition
export type SelectionMode = "month-range" | "last-n" | "all";

/**
 * Normalized representation of an Are.na block
 */
export type BlockModel = {
  id: string;
  kind: BlockKind;
  title?: string;
  createdAt: string; // ISO 8601
  sourceUrl: string; // are.na block URL
  channel: ChannelRef;

  // Content fields (mutually exclusive based on kind)
  html?: string; // for text blocks
  linkUrl?: string; // for link blocks
  description?: string; // link preview/notes
  image?: ImageRef; // for image blocks
  attachment?: AttachmentRef; // for attachment blocks
};

/**
 * Reference to a channel
 */
export type ChannelRef = {
  id: string;
  slug: string;
  title: string;
};

/**
 * Image reference within a block
 */
export type ImageRef = {
  url: string;
  caption?: string;
};

/**
 * Attachment reference within a block
 */
export type AttachmentRef = {
  url: string;
  mime?: string;
  filename?: string;
};

/**
 * A chapter in the book (one per channel)
 */
export type ChapterModel = {
  id: string;
  title: string;
  xhtml: string;
};

/**
 * An asset (image/file) to be embedded in the EPUB
 */
export type AssetModel = {
  id: string; // stable id (hash of URL)
  href: string; // EPUB storage path: images/a1b2c3.jpg
  contentRef: string; // XHTML reference path: ../images/a1b2c3.jpg
  mediaType: string; // image/jpeg etc
  data: Uint8Array;
};

/**
 * The complete book model ready for EPUB generation
 */
export type BookModel = {
  title: string;
  description?: string;
  language: string; // "en" or "pt"
  authors: string[];
  modifiedISO: string; // ISO 8601
  chapters: ChapterModel[];
  assets: AssetModel[];
  css: string;
};

/**
 * Edition manifest for reproducible builds
 */
export type EditionManifest = {
  month: string; // YYYY-MM
  channels: ChannelRef[];
  blockIds: string[];
  builtAt: string; // ISO 8601
  mode: SelectionMode;
  language: string;
};

/**
 * CLI options for the build command
 */
export type BuildOptions = {
  month: string; // YYYY-MM
  channels: string[]; // channel slugs
  mode: SelectionMode;
  language: string;
  outDir: string;
  noCache?: boolean;
  cacheDir?: string;
};

/**
 * Raw Are.na API response types
 */
export namespace ArenaAPI {
  export type User = {
    id: number;
    slug: string;
    username: string;
    first_name: string;
    last_name: string;
    avatar: string;
  };

  export type Channel = {
    id: number;
    title: string;
    slug: string;
    status: "public" | "closed" | "private";
    user_id: number;
    user: User;
    length: number;
    created_at: string;
    updated_at: string;
    contents?: Block[];
  };

  export type Block = {
    id: number;
    title: string | null;
    content: string | null;
    content_html: string | null;
    description: string | null;
    description_html: string | null;
    source: { url: string } | null;
    image: {
      filename: string;
      content_type: string;
      original: { url: string };
      large: { url: string };
      display: { url: string };
      thumb: { url: string };
    } | null;
    attachment: {
      file_name: string;
      file_size: number;
      content_type: string;
      url: string;
    } | null;
    class: "Text" | "Image" | "Link" | "Attachment" | "Channel" | "Media";
    created_at: string;
    updated_at: string;
    user: User;
  };

  export type ChannelContentsResponse = {
    contents: Block[];
    length: number;
    current_page: number;
    per: number;
    total_pages: number;
  };
}

