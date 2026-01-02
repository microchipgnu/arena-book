import { createHash } from "crypto";
import { join, extname } from "path";
import { readdir } from "fs/promises";
import type { AssetModel, BlockModel } from "@arena-epub/shared";

const RATE_LIMIT_DELAY_MS = 100; // Delay between asset downloads

/**
 * Generate a stable hash ID from a URL
 */
function hashUrl(url: string): string {
  return createHash("sha256").update(url).digest("hex").slice(0, 12);
}

/**
 * Get file extension from URL or Content-Type
 */
function getExtension(url: string, contentType?: string): string {
  // Try to get from Content-Type first
  if (contentType) {
    const mimeToExt: Record<string, string> = {
      "image/jpeg": ".jpg",
      "image/jpg": ".jpg",
      "image/png": ".png",
      "image/gif": ".gif",
      "image/webp": ".webp",
      "image/svg+xml": ".svg",
    };
    const ext = mimeToExt[contentType.split(";")[0]?.trim() ?? ""];
    if (ext) return ext;
  }

  // Fall back to URL extension
  try {
    const urlExt = extname(new URL(url).pathname);
    if (urlExt) return urlExt;
  } catch {
    // Invalid URL, ignore
  }

  // Default to .jpg
  return ".jpg";
}

/**
 * Get media type from extension or Content-Type
 */
function getMediaType(extension: string, contentType?: string): string {
  if (contentType) {
    const type = contentType.split(";")[0]?.trim();
    if (type) return type;
  }

  const extToMime: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
  };

  return extToMime[extension.toLowerCase()] || "application/octet-stream";
}

type AssetDownloaderOptions = {
  cacheDir: string;
  noCache?: boolean;
};

/**
 * Asset downloader with caching and deduplication
 */
export class AssetDownloader {
  private cacheDir: string;
  private noCache: boolean;
  private downloadedUrls = new Map<string, AssetModel>();
  private lastDownloadTime = 0;
  private initialized = false;

  constructor(options: AssetDownloaderOptions) {
    this.cacheDir = options.cacheDir;
    this.noCache = options.noCache ?? false;
  }

  /**
   * Ensure cache directory exists
   */
  private async ensureCacheDir(): Promise<void> {
    if (this.initialized) return;
    await Bun.$`mkdir -p ${this.cacheDir}`.quiet();
    this.initialized = true;
  }

  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastDownloadTime;
    if (elapsed < RATE_LIMIT_DELAY_MS) {
      await Bun.sleep(RATE_LIMIT_DELAY_MS - elapsed);
    }
    this.lastDownloadTime = Date.now();
  }

  private getCachePath(id: string, ext: string): string {
    return join(this.cacheDir, `${id}${ext}`);
  }

  /**
   * Find a cached file by ID (any extension)
   */
  private async findCachedFile(id: string): Promise<string | null> {
    try {
      await this.ensureCacheDir();
      const files = await readdir(this.cacheDir);
      const match = files.find((f) => f.startsWith(id + "."));
      return match ? join(this.cacheDir, match) : null;
    } catch {
      return null;
    }
  }

  /**
   * Download a single asset, with caching and deduplication
   */
  async downloadAsset(url: string): Promise<AssetModel | null> {
    // Check if already downloaded in this session
    const existing = this.downloadedUrls.get(url);
    if (existing) {
      return existing;
    }

    const id = hashUrl(url);

    try {
      await this.ensureCacheDir();

      // Check cache first
      if (!this.noCache) {
        const cachedFile = await this.findCachedFile(id);
        if (cachedFile) {
          const file = Bun.file(cachedFile);
          if (await file.exists()) {
            console.log(`[assets] Cache hit: ${id}`);
            const data = await file.arrayBuffer();
            const ext = extname(cachedFile);
              const asset: AssetModel = {
                id,
                href: `images/${id}${ext}`, // EPUB storage path
                contentRef: `../images/${id}${ext}`, // XHTML reference path
                mediaType: getMediaType(ext),
                data: new Uint8Array(data),
              };
            this.downloadedUrls.set(url, asset);
            return asset;
          }
        }
      }

      // Download the asset
      await this.rateLimit();
      console.log(`[assets] Downloading: ${url.slice(0, 80)}...`);

      const response = await fetch(url);
      if (!response.ok) {
        console.error(
          `[assets] Failed to download: ${url} (${response.status})`
        );
        return null;
      }

      const contentType = response.headers.get("Content-Type") ?? undefined;
      const ext = getExtension(url, contentType);
      const mediaType = getMediaType(ext, contentType);

      const arrayBuffer = await response.arrayBuffer();
      const data = new Uint8Array(arrayBuffer);

      // Cache the asset
      const cachePath = this.getCachePath(id, ext);
      await Bun.write(cachePath, data);

      const asset: AssetModel = {
        id,
        href: `images/${id}${ext}`, // EPUB storage path
        contentRef: `../images/${id}${ext}`, // XHTML reference path
        mediaType,
        data,
      };

      this.downloadedUrls.set(url, asset);
      return asset;
    } catch (error) {
      console.error(`[assets] Error downloading ${url}:`, error);
      return null;
    }
  }

  /**
   * Extract all image URLs from blocks (includes link blocks with preview images)
   */
  collectImageUrls(blocks: BlockModel[]): string[] {
    const urls: string[] = [];

    for (const block of blocks) {
      // Collect from any block that has an image (image blocks, link blocks with previews, etc.)
      if (block.image?.url) {
        urls.push(block.image.url);
      }
    }

    return [...new Set(urls)]; // Dedupe
  }

  /**
   * Download all images from blocks
   */
  async downloadBlockAssets(blocks: BlockModel[]): Promise<AssetModel[]> {
    const urls = this.collectImageUrls(blocks);
    console.log(`[assets] Found ${urls.length} unique images to download`);

    const assets: AssetModel[] = [];

    for (const url of urls) {
      const asset = await this.downloadAsset(url);
      if (asset) {
        assets.push(asset);
      }
    }

    console.log(`[assets] Downloaded ${assets.length} assets`);
    return assets;
  }

  /**
   * Get the content reference path for an image URL (for use in XHTML)
   */
  getAssetContentRef(url: string): string | null {
    const asset = this.downloadedUrls.get(url);
    return asset?.contentRef ?? null;
  }

  /**
   * Update image URLs in blocks to use local hrefs
   */
  updateBlockImageUrls(blocks: BlockModel[]): BlockModel[] {
    return blocks.map((block) => {
      if (block.kind === "image" && block.image?.url) {
        const contentRef = this.getAssetContentRef(block.image.url);
        if (contentRef) {
          return {
            ...block,
            image: {
              ...block.image,
              url: contentRef,
            },
          };
        }
      }
      return block;
    });
  }
}
