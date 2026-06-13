import 'server-only';

export interface HellocashArticle {
  [key: string]: unknown;
}

export interface HellocashClient {
  fetchArticles(): Promise<HellocashArticle[]>;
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
<<<<<<< HEAD
      throw new Error(`helloCash ${res.status} ${res.statusText} ${body}`.trim());
=======
      throw new Error(`helloCash request failed: ${res.status} ${res.statusText} ${body}`.trim());
>>>>>>> origin/main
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

<<<<<<< HEAD
  function getArticleId(article: HellocashArticle): unknown {
    return article['article_id'] ?? article['articleID'] ?? article['id'] ?? null;
=======
  function extractTotal(data: unknown): number | null {
    if (!data || typeof data !== 'object') return null;
    const obj = data as Record<string, unknown>;
    for (const key of ['total', 'totalCount', 'total_count', 'count', 'total_items']) {
      if (typeof obj[key] === 'number' && (obj[key] as number) > 0) return obj[key] as number;
    }
    return null;
  }

  function getArticleId(article: HellocashArticle): unknown {
    return (
      article['articleID'] ??
      article['article_id'] ??
      article['id'] ??
      article['itemID'] ??
      null
    );
>>>>>>> origin/main
  }

  return {
    async fetchArticles() {
<<<<<<< HEAD
      // Page 1: no params → response contains count (total), limit (page size), offset (current page)
      const firstRaw = await get('/articles');
      const firstItems = extractList(firstRaw);
      if (firstItems.length === 0) return [];

      const rawObj = firstRaw as Record<string, unknown>;
      // count is returned as a string "2031"
      const totalCount = parseInt(String(rawObj['count'] ?? '0'), 10);
      const pageSize =
        typeof rawObj['limit'] === 'number'
          ? (rawObj['limit'] as number)
          : firstItems.length;

      const all: HellocashArticle[] = [];
      const seenIds = new Set<unknown>();

      for (const item of firstItems) {
        const id = getArticleId(item);
        if (!seenIds.has(id)) { seenIds.add(id); all.push(item); }
      }

      // offset in helloCash response is a 1-based page number, not item offset.
      // To get page 2: ?limit=250&offset=2, page 3: ?limit=250&offset=3, …
      if (totalCount > pageSize && pageSize > 0) {
        const totalPages = Math.ceil(totalCount / pageSize);
        for (let page = 2; page <= totalPages && page <= 200; page++) {
          const raw = await get(`/articles?limit=${pageSize}&offset=${page}`);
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

=======
      const all: HellocashArticle[] = [];
      const seenIds = new Set<unknown>();
      let page = 1;

      while (page <= 200) {
        // Page 1: no params (some APIs return all items without pagination params)
        // Page 2+: add ?page=N
        const path = page === 1 ? '/articles' : `/articles?page=${page}`;
        const raw = await get(path);
        const items = extractList(raw);

        if (items.length === 0) break;

        // Dedup: stop if we're receiving items we've already seen (loop detection)
        const newItems = items.filter((item) => {
          const id = getArticleId(item) ?? JSON.stringify(item).slice(0, 100);
          if (seenIds.has(id)) return false;
          seenIds.add(id);
          return true;
        });

        if (newItems.length === 0) break; // all duplicates → looped
        all.push(...newItems);

        // If response advertises a total, stop when we've reached it
        const total = extractTotal(raw);
        if (total !== null && all.length >= total) break;

        page++;
      }

>>>>>>> origin/main
      return all;
    },
  };
}
