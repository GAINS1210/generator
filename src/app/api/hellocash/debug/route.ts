import { NextResponse } from 'next/server';
import 'server-only';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Debug endpoint: returns the raw first-page response from helloCash
 * so we can inspect pagination fields and article structure.
 * Remove or protect this endpoint once debugging is done.
 */
export async function GET() {
  const token = process.env.HELLOCASH_API_TOKEN;
  const baseUrl =
    process.env.HELLOCASH_API_BASE_URL ?? 'https://api.hellocash.business/api/v1';

  if (!token) {
    return NextResponse.json({ error: 'Missing HELLOCASH_API_TOKEN' }, { status: 500 });
  }

  try {
    const res = await fetch(`${baseUrl}/articles`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return NextResponse.json(
        { error: `helloCash ${res.status} ${res.statusText}`, body },
        { status: 502 },
      );
    }

    const data = await res.json();

    // Summarise the shape without returning all 1000+ articles
    const isArray = Array.isArray(data);
    const items: unknown[] = isArray
      ? (data as unknown[])
      : Array.isArray((data as Record<string, unknown>)['articles'])
        ? ((data as Record<string, unknown>)['articles'] as unknown[])
        : [];

    const topLevelKeys = isArray ? ['(bare array)'] : Object.keys(data as object);
    const firstArticleKeys = items[0] ? Object.keys(items[0] as object) : [];

    // Probe category endpoints
    const categoryProbe: Record<string, unknown> = {};
    for (const path of [
      '/articles/categories',
      '/articlegroups',
      '/articleGroups',
      '/article-groups',
      '/categories',
      '/groups',
      '/articlecategories',
      '/articleCategories',
      '/article-categories',
    ]) {
      try {
        const cr = await fetch(`${baseUrl}${path}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          cache: 'no-store',
        });
        if (cr.ok) {
          const cd = await cr.json();
          const cItems = Array.isArray(cd) ? cd : (cd as Record<string,unknown>)['articleGroups'] ?? (cd as Record<string,unknown>)['groups'] ?? (cd as Record<string,unknown>)['categories'] ?? cd;
          const sample = Array.isArray(cItems) ? cItems.slice(0, 3) : cItems;
          categoryProbe[path] = { status: cr.status, sample };
        } else {
          categoryProbe[path] = { status: cr.status };
        }
      } catch (e) {
        categoryProbe[path] = { error: String(e) };
      }
    }

    // Probe page 2 with offset
    let page2count = 0;
    try {
      const p2 = await fetch(`${baseUrl}/articles?limit=250&offset=250`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        cache: 'no-store',
      });
      if (p2.ok) {
        const p2d = await p2.json() as Record<string, unknown>;
        const p2items = Array.isArray(p2d) ? p2d : (p2d['articles'] as unknown[] ?? []);
        page2count = Array.isArray(p2items) ? p2items.length : 0;
      }
    } catch { /* ignore */ }

    return NextResponse.json({
      response_shape: isArray ? 'bare array' : 'object',
      top_level_keys: topLevelKeys,
      item_count_page1: items.length,
      item_count_page2_offset250: page2count,
      count_field: (data as Record<string, unknown>)?.['count'] ?? null,
      limit_field: (data as Record<string, unknown>)?.['limit'] ?? null,
      offset_field: (data as Record<string, unknown>)?.['offset'] ?? null,
      first_article_keys: firstArticleKeys,
      first_article_sample: items[0] ?? null,
      category_endpoints: categoryProbe,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
