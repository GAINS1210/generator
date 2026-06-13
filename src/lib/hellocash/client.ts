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
    process.env.HELLOCASH_API_BASE_URL ??
    'https://api.hellocash.business/api/v1';

  if (!token) {
    throw new Error('Missing HELLOCASH_API_TOKEN');
  }

  async function get(path: string): Promise<unknown> {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(
        `helloCash request failed: ${res.status} ${res.statusText} ${body}`.trim(),
      );
    }

    return res.json();
  }

  function extractList(data: unknown): HellocashArticle[] {
    if (Array.isArray(data)) return data as HellocashArticle[];
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      // try common wrapper keys
      for (const key of ['articles', 'items', 'data', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as HellocashArticle[];
      }
    }
    return [];
  }

  return {
    async fetchArticles() {
      const PAGE_SIZE = 500;
      const all: HellocashArticle[] = [];

      for (let page = 1; page <= 200; page++) {
        const raw = await get(`/articles?count=${PAGE_SIZE}&page=${page}`);
        const items = extractList(raw);
        all.push(...items);
        // Fewer items than requested → this was the last page
        if (items.length < PAGE_SIZE) break;
      }

      return all;
    },
  };
}
