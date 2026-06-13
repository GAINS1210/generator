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

    return NextResponse.json({
      response_shape: isArray ? 'bare array' : 'object',
      top_level_keys: topLevelKeys,
      item_count_page1: items.length,
      // Pagination fields if any
      total: (data as Record<string, unknown>)?.['total'] ?? null,
      count: (data as Record<string, unknown>)?.['count'] ?? null,
      pages: (data as Record<string, unknown>)?.['pages'] ?? null,
      page: (data as Record<string, unknown>)?.['page'] ?? null,
      has_more: (data as Record<string, unknown>)?.['has_more'] ?? null,
      // First article structure (field names only, no values)
      first_article_keys: firstArticleKeys,
      // First article with actual values (to check category/manufacturer fields)
      first_article_sample: items[0] ?? null,
      // Last article too
      last_article_sample: items[items.length - 1] ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
