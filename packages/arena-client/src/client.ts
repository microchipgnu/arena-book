import type { ArenaAPI } from "@arena-epub/shared";
import { ResponseCache } from "./cache.ts";

const BASE_URL = "https://api.are.na/v2";
const DEFAULT_PER_PAGE = 100;
const RATE_LIMIT_DELAY_MS = 500; // ~120 requests/minute with buffer

type ClientOptions = {
  token?: string;
  cacheDir: string;
  noCache?: boolean;
};

/**
 * Are.na API client with rate limiting and caching
 */
export class ArenaClient {
  private cache: ResponseCache;
  private token?: string;
  private noCache: boolean;
  private lastRequestTime = 0;

  constructor(options: ClientOptions) {
    this.cache = new ResponseCache(options.cacheDir);
    this.token = options.token;
    this.noCache = options.noCache ?? false;
  }

  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastRequestTime;
    if (elapsed < RATE_LIMIT_DELAY_MS) {
      await Bun.sleep(RATE_LIMIT_DELAY_MS - elapsed);
    }
    this.lastRequestTime = Date.now();
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };
    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }
    return headers;
  }

  private async fetch<T>(endpoint: string): Promise<T> {
    await this.rateLimit();

    const url = `${BASE_URL}${endpoint}`;
    console.log(`[arena-client] Fetching: ${url}`);

    const response = await fetch(url, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error(
        `Are.na API error: ${response.status} ${response.statusText}`
      );
    }

    return response.json() as Promise<T>;
  }

  /**
   * Fetch channel metadata
   */
  async getChannel(slug: string): Promise<ArenaAPI.Channel> {
    const cacheKey = this.cache.getCacheKey(slug);

    if (!this.noCache) {
      const cached = await this.cache.get<ArenaAPI.Channel>(cacheKey);
      if (cached) {
        console.log(`[arena-client] Cache hit: ${cacheKey}`);
        return cached;
      }
    }

    const channel = await this.fetch<ArenaAPI.Channel>(`/channels/${slug}`);
    await this.cache.set(cacheKey, channel);
    return channel;
  }

  /**
   * Fetch a single page of channel contents
   */
  async getChannelContentsPage(
    slug: string,
    page: number
  ): Promise<ArenaAPI.ChannelContentsResponse> {
    const cacheKey = this.cache.getCacheKey(slug, page);

    if (!this.noCache) {
      const cached =
        await this.cache.get<ArenaAPI.ChannelContentsResponse>(cacheKey);
      if (cached) {
        console.log(`[arena-client] Cache hit: ${cacheKey}`);
        return cached;
      }
    }

    const response = await this.fetch<ArenaAPI.ChannelContentsResponse>(
      `/channels/${slug}/contents?page=${page}&per=${DEFAULT_PER_PAGE}`
    );
    await this.cache.set(cacheKey, response);
    return response;
  }

  /**
   * Fetch all blocks from a channel (handles pagination)
   */
  async getAllChannelBlocks(slug: string): Promise<ArenaAPI.Block[]> {
    const allBlocks: ArenaAPI.Block[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const response = await this.getChannelContentsPage(slug, page);
      allBlocks.push(...response.contents);

      hasMore = page < response.total_pages;
      page++;
    }

    console.log(
      `[arena-client] Fetched ${allBlocks.length} blocks from ${slug}`
    );
    return allBlocks;
  }

  /**
   * Filter blocks by date range
   */
  filterBlocksByDateRange(
    blocks: ArenaAPI.Block[],
    startDate: Date,
    endDate: Date
  ): ArenaAPI.Block[] {
    return blocks.filter((block) => {
      const createdAt = new Date(block.created_at);
      return createdAt >= startDate && createdAt < endDate;
    });
  }

  /**
   * Get blocks for a specific month
   */
  async getBlocksForMonth(
    slug: string,
    month: string
  ): Promise<ArenaAPI.Block[]> {
    // Parse month (YYYY-MM)
    const [year, monthNum] = month.split("-").map(Number);
    if (!year || !monthNum) {
      throw new Error(`Invalid month format: ${month}. Expected YYYY-MM`);
    }

    const startDate = new Date(year, monthNum - 1, 1);
    const endDate = new Date(year, monthNum, 1);

    const allBlocks = await this.getAllChannelBlocks(slug);
    return this.filterBlocksByDateRange(allBlocks, startDate, endDate);
  }

  /**
   * Get the last N blocks from a channel
   */
  async getLastNBlocks(slug: string, n: number): Promise<ArenaAPI.Block[]> {
    const allBlocks = await this.getAllChannelBlocks(slug);
    // Are.na returns blocks in reverse chronological order by default
    return allBlocks.slice(0, n);
  }
}

