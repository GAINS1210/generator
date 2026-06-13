import 'server-only';

/**
 * Minimal helloCash API client. READ-ONLY by design: this tool must never
 * write product changes back to helloCash, so only GET helpers exist here.
 *
 * The token comes from HELLOCASH_API_TOKEN and never leaves the server.
 */

export interface HellocashArticle {
  // helloCash field names are kept loose because the exact payload varies by
  // account; mapArticle() normalises whatever shape arrives.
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
      // Always hit the live API; never serve a stale cached response.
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

  return {
    async fetchArticles() {
      const data = await get('/articles');
      // helloCash may wrap the list under `articles` or return a bare array.
      if (Array.isArray(data)) {
        return data as HellocashArticle[];
      }
      if (data && typeof data === 'object' && 'articles' in data) {
        const list = (data as { articles?: unknown }).articles;
        return Array.isArray(list) ? (list as HellocashArticle[]) : [];
      }
      return [];
    },
  };
}
