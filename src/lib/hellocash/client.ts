import 'server-only';

export interface HellocashArticle {
  [key: string]: unknown;
}

/** Result of a full paginated fetch, including diagnostics for the Sync tool. */
export interface FetchArticlesResult {
  articles: HellocashArticle[];
  /** The `count` helloCash reports for the whole catalogue (its own total). */
  totalAvailable: number | null;
  /** How many pages we actually requested. */
  pagesFetched: number;
}

export interface HellocashClient {
  fetchArticles(): Promise<FetchArticlesResult>;
}

export function createHellocashClient(): HellocashClient {
  const token = process.env.HELLOCASH_API_TOKEN;
  const baseUrl =
    process.env.HELLOCASH_API_BASE_URL ?? 'https://api.hellocash.business/api/v1';

  if (!token) throw new Error('Missing HELLOCASH_API_TOKEN');

  async function get(path: string): Promise<unknown> {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`helloCash ${res.status} ${res.statusText} ${body}`.trim());
    }
    return res.json();
  }

  function extractList(data: unknown): HellocashArticle[] {
    if (Array.isArray(data)) return data as HellocashArticle[];
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      for (const key of ['articles', 'items', 'data', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as HellocashArticle[];
      }
    }
    return [];
  }

  function getArticleId(article: HellocashArticle): unknown {
    return article['article_id'] ?? article['articleID'] ?? article['id'] ?? null;
  }

  return {
    async fetchArticles(): Promise<FetchArticlesResult> {
      // Page 1: no params → response contains count (total), limit (page size), offset (current page)
      const firstRaw = await get('/articles');
      const firstItems = extractList(firstRaw);

      const rawObj = firstRaw as Record<string, unknown>;
      // count is returned as a string "2031"
      const parsedCount = parseInt(String(rawObj['count'] ?? ''), 10);
      const totalAvailable = Number.isFinite(parsedCount) ? parsedCount : null;

      if (firstItems.length === 0) {
        return { articles: [], totalAvailable, pagesFetched: 1 };
      }

      const pageSize =
        typeof rawObj['limit'] === 'number'
          ? (rawObj['limit'] as number)
          : firstItems.length;

      const all: HellocashArticle[] = [];
      const seenIds = new Set<unknown>();
      let pagesFetched = 1;

      for (const item of firstItems) {
        const id = getArticleId(item);
        if (!seenIds.has(id)) { seenIds.add(id); all.push(item); }
      }

      // offset in helloCash response is a 1-based page number, not item offset.
      // To get page 2: ?limit=250&offset=2, page 3: ?limit=250&offset=3, …
      const total = totalAvailable ?? 0;
      if (total > pageSize && pageSize > 0) {
        const totalPages = Math.ceil(total / pageSize);
        for (let page = 2; page <= totalPages && page <= 200; page++) {
          const raw = await get(`/articles?limit=${pageSize}&offset=${page}`);
          pagesFetched += 1;
          const items = extractList(raw);
          if (items.length === 0) break;

          let added = 0;
          for (const item of items) {
            const id = getArticleId(item);
            if (!seenIds.has(id)) { seenIds.add(id); all.push(item); added++; }
          }
          if (added === 0) break; // dedup loop detection
        }
      }

      return { articles: all, totalAvailable, pagesFetched };
    },
  };
}
