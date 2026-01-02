import { join } from "path";

/**
 * Simple file-based cache for Are.na API responses
 */
export class ResponseCache {
  constructor(private cacheDir: string) {}

  private getCachePath(key: string): string {
    // Sanitize key for filesystem
    const safeKey = key.replace(/[^a-zA-Z0-9-_]/g, "_");
    return join(this.cacheDir, `${safeKey}.json`);
  }

  async get<T>(key: string): Promise<T | null> {
    const path = this.getCachePath(key);
    const file = Bun.file(path);

    if (await file.exists()) {
      try {
        const text = await file.text();
        return JSON.parse(text) as T;
      } catch {
        return null;
      }
    }
    return null;
  }

  async set<T>(key: string, data: T): Promise<void> {
    const path = this.getCachePath(key);

    // Ensure directory exists
    const dir = join(path, "..");
    await Bun.$`mkdir -p ${dir}`.quiet();

    await Bun.write(path, JSON.stringify(data, null, 2));
  }

  async has(key: string): Promise<boolean> {
    const path = this.getCachePath(key);
    const file = Bun.file(path);
    return file.exists();
  }

  getCacheKey(channelSlug: string, page?: number): string {
    if (page !== undefined) {
      return `channel-${channelSlug}-page-${page}`;
    }
    return `channel-${channelSlug}`;
  }
}

