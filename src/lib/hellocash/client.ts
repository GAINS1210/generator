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
      throw new Error(`helloCash request failed: ${res.status} ${res.statusText} ${body}`.trim());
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
  }

  return {
    async fetchArticles() {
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

      return all;
    },
  };
}
