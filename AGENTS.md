<<<<<<< HEAD
# MuscleZone Pricetag Generator — AI Handoff Context

## What This Is

Internal web tool for a Viennese fitness supplement store (MuscleZone).
Purpose: generate A4 price-tag sheets (print/PDF) sourced from the helloCash POS system.
Live at **https://pricetag.musclezone.at** (Vercel, auto-deploys from `main`).

Replaces a PHP/HTML single-page app. Same UX, modern stack.

---

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 App Router + React 19 + TypeScript |
| Styling | Tailwind CSS v4 |
| Database | Supabase Postgres |
| Auth | Supabase Auth — **currently DISABLED** (see proxy.ts) |
| Deployment | Vercel (branch `main` → auto-deploy) |
| POS source | helloCash REST API v1 (read-only, server-side only) |

---

## Breaking: This Is NOT Standard Next.js

<!-- BEGIN:nextjs-agent-rules -->
Next.js 16 has breaking changes from training data:
- **Middleware file is `src/proxy.ts`**, NOT `middleware.ts`
- Read `node_modules/next/dist/docs/` before changing routing/middleware
- App Router is used throughout (`src/app/`)
<!-- END:nextjs-agent-rules -->

---

## Auth Status: DISABLED

`src/proxy.ts` passes all requests through without auth checks:
```typescript
export function proxy() { return NextResponse.next(); }
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
```
This is intentional — the store is internal and the client prefers no login.
To re-enable: restore Supabase session check in proxy.ts.

---

## Environment Variables (set in Vercel, NOT in .env.local)

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server | Anon/publishable key (RLS) |
| `SUPABASE_SECRET_KEY` | **Server only** | Service-role key (admin client, sync) |
| `HELLOCASH_API_TOKEN` | **Server only** | helloCash Bearer token (read-only) |
| `HELLOCASH_API_BASE_URL` | Server | Default: `https://api.hellocash.business/api/v1` |

**Important:** Code accepts both `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (fallback) because the var was renamed.
`NEXT_PUBLIC_*` vars are embedded at build time — a rebuild is needed after changing them.

---

## Database Schema

Migrations live in `supabase/migrations/` (additive, non-destructive).
Migrations 0001, 0002, 0003 are **already applied** in the live Supabase project.

| Table / View | Role |
|---|---|
| `products` | Mirror of helloCash articles (managed by sync) |
| `product_overrides` | Local edits — NEVER overwritten by sync |
| `categories` | Category lookup (name → id) |
| `sync_cache` | SHA-256 hash per external article for incremental sync |
| `sync_runs` | Sync log: created / updated / unchanged / skipped counts |
| `label_settings` | Label layout, fonts, dimensions |
| `label_selection_sets` / `label_selection_items` | Saved product selections |
| `effective_products` (view) | `coalesce(override, source)` — what the UI reads |

`effective_products` view merge logic: for each field (name, price, category, EAN, icon),
the override wins over the source value.

### RLS Policies (migration 0003)

Since auth is disabled, anon users must be able to read/write:
- `product_overrides`: anon full access
- `sync_cache`: anon full access
- `label_selection_sets` / `label_selection_items`: anon full access
- `sync_runs`: anon read-only; service_role write-only

**Admin client** (`getSupabaseAdmin()` using `SUPABASE_SECRET_KEY`) bypasses RLS.
Use it for: sync writes, reading sync_runs, saving overrides, label selections, settings.
Do NOT use `createClient()` (anon) for mutations — it goes through RLS.

---

## Supabase Client Usage Rules

```typescript
// Server-side admin (bypasses RLS) — for sync, mutations, reads that need all rows
import { getSupabaseAdmin } from '@/lib/supabase/admin';
const supabase = getSupabaseAdmin();

// Server-side anon (subject to RLS) — for public reads only
import { createClient } from '@/lib/supabase/server';
const supabase = createClient();
```

`getSupabaseAdmin()` is **lazy** — throws at call time, not at build time, when `SUPABASE_SECRET_KEY` is missing.
`createClient()` must be called **inside try/catch** in server components (Next.js 16 lint rule).
JSX must **not** be rendered inside try/catch blocks (Next.js 16 lint rule).

### Supabase Row Limit

Supabase returns max 1000 rows per query by default. Use `.range()` pagination in a loop:
```typescript
let from = 0;
const CHUNK = 1000;
while (true) {
  const { data } = await supabase.from('effective_products').select('*').range(from, from + CHUNK - 1);
  all.push(...data ?? []);
  if ((data?.length ?? 0) < CHUNK) break;
  from += CHUNK;
}
```
See `src/lib/products/queries.ts` for the full implementation.

---

## helloCash API

Base URL: `https://api.hellocash.business/api/v1`
Auth: `Authorization: Bearer <HELLOCASH_API_TOKEN>`
Mode: **read-only** — never write back to helloCash.

### Pagination (confirmed from live API debug)

First call: `GET /articles` (no params)
Response shape:
```json
{
  "articles": [...],
  "count": "2031",   // STRING, not number — total article count
  "limit": 250,      // page size
  "offset": 1        // 1-based page number (NOT item offset)
}
```

Pages 2+: `GET /articles?limit=250&offset=2`, `?limit=250&offset=3`, etc.
`offset` is a **1-based page number**, not an item byte/row offset.
Stop when: `items.length === 0`, or all items are duplicates, or page > 200.

### Article Field Names (confirmed from live API)

| helloCash field | Our DB field | Notes |
|---|---|---|
| `article_id` | `external_id` | Primary identifier |
| `article_name` | `name` | Full name e.g. "DY Nutrition - Shadowhey Vanilla Flavour" |
| `article_gross_sellingPrice` | `price_cents` | Decimal string e.g. `"14.9"` → 1490 cents |
| `article_eanCode` | `ean` | EAN/barcode |
| `article_comment` | `quantity` | Content/size e.g. "100 Kapseln", "908g" |
| `article_unit` | `unit` | Unit of sale e.g. "Stück" |
| `article_category_id` | (numeric, ignored) | Numeric category ID only — no name available |

**Manufacturer**: helloCash has no manufacturer field. Extract from `article_name` prefix:
`"DY Nutrition - Shadowhey Vanilla Flavour"` → manufacturer = `"DY Nutrition"`
Split on first `" - "` (space-dash-space).

**Category names**: All helloCash category/group endpoints return 400.
Only `article_category_id` (numeric) is available. Set `category_name = null` in sync.
Categories from the legacy data import remain intact in the `categories` table.

### helloCash Client: `src/lib/hellocash/client.ts`

Implements `fetchArticles()` with full pagination. Correctly handles:
- Parsing `count` as string: `parseInt(String(rawObj['count'] ?? '0'), 10)`
- 1-based page offset: `?limit=250&offset=2`, `?limit=250&offset=3`, …
- Dedup by `article_id` to prevent duplicates across pages

### Article Mapping: `src/lib/hellocash/mapArticle.ts`

Maps a raw helloCash article to `NormalizedArticle`. Uses the confirmed field names above.
`manufacturer` is extracted from the name prefix before `" - "`.

---

## Sync Flow

`POST /api/hellocash/sync` → `src/lib/sync/syncHellocash.ts`

1. Fetch all articles from helloCash (paginated, typically ~9 pages × 250 articles = ~2031)
2. For each article: compute SHA-256 hash of payload
3. Compare to `sync_cache` hash — skip if unchanged
4. Upsert changed/new articles into `products` (200-row batches)
5. Mark missing articles as `active = false` (never deleted)
6. Update `last_seen_at` timestamps (500-row batches)
7. Insert row into `sync_runs` with counts

Route has `maxDuration = 60` (Vercel serverless limit).
All DB writes use `getSupabaseAdmin()`.

Sync is triggered from the `/sync` page (button click) or via direct POST.

---

## App Routes

| Route | Description |
|---|---|
| `/` | **Main page** — full generator with product picker + live preview |
| `/products` | Product list with category filter, "locally changed" badges |
| `/products/[id]` | Product detail: source vs override, edit/reset override |
| `/labels` | Same as `/` (generator) |
| `/settings` | Label layout settings |
| `/sync` | Trigger sync + show sync history |

Root `/` is the generator (not a redirect). `src/app/page.tsx` renders `LabelsWorkbench` directly.

---

## Key Components

### `src/components/labels/LabelsWorkbench.tsx`
Two-column layout:
- Left: `ProductPicker` (category filter + product table with checkboxes)
- Right: sticky sidebar with `PriceTagPreview` scaled by zoom slider
- State: `activeId` (product shown in preview), `selectedIds` Set, `zoom`

### `src/components/labels/ProductPicker.tsx`
- 8-column table, Alle/Keine (all/none) buttons
- `onActivate(id)` → updates preview
- `onSelectAll(ids)` / `onSelectNone()` callbacks
- Category filter dropdown at top

### `src/components/labels/PriceTagPreview.tsx`
Matches the old PHP app's exact label design:
- Black header bar: manufacturer name in uppercase
- Bold product name (up to 2 lines)
- Quantity text below name
- Price block right-aligned: large euros + superscript cents stacked with € symbol
- Horizontal separator line
- Right-aligned footer: "Price per: [unit]"
- Default label size: 5.03 × 3.75 cm

### `src/components/layout/AppNav.tsx`
- Brand "MuscleZone" links to "/"
- Nav: Generator, Produkte, Sync, Einstellungen
- No logout button (auth disabled)

---

## Debug Endpoint (TEMPORARY — remove after verifying sync)

`GET /api/hellocash/debug` — returns raw API response shape, pagination fields, confirmed
field names, category endpoint probe results, and page 2 item count.
File: `src/app/api/hellocash/debug/route.ts`

---

## Known Issues / Pending Tasks

1. **Verify sync after mapArticle.ts fix**: Field names in mapArticle.ts were previously wrong
   (camelCase guesses vs confirmed `article_*` names). Now fixed. Run a full sync and check
   products have correct names, prices, and quantities.

2. **Category names are null**: helloCash provides no category name endpoint.
   Products synced from helloCash will have `category_name = null`.
   Existing categories from the legacy import are unaffected.

3. **Remove debug endpoint** after confirming sync works end-to-end.

4. **~2031 products expected after sync**: helloCash has 2031 articles as of June 2026.
   Pre-import populated ~1298. A fresh sync should upsert the remainder.

---

## Security Rules

- **Never commit**: `.env`, `.env.local`, `SUPABASE_SECRET_KEY`, `HELLOCASH_API_TOKEN`
- Secret/service-role key and helloCash token are **server-side only**
- Client code sees only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- helloCash is **read-only** — never write back to it

---

## Migrations Already Applied in Production

- `0001_extended_product_model.sql` — adds payload_hash, missing_since, last_seen_at, last_synced_at; creates product_overrides, sync_cache, label_selection_sets, label_selection_items
- `0002_effective_products_view.sql` — creates effective_products view
- `0003_anon_rls_policies.sql` — grants anon access to app tables (needed since auth is disabled)

New migrations go in `supabase/migrations/` and must be applied manually in Supabase SQL Editor
(no local Supabase CLI is configured).
=======
# MuscleZone Pricetag Generator — Projektkontext für KI-Assistenten

## Was ist das?

Internes Webtool für einen Fitness-Supplement-Store (MuscleZone, Wien).
Zweck: Preisschilder (A4-Bögen, PDF/Print) aus dem Kassen-System helloCash erzeugen.
Läuft auf **https://pricetag.musclezone.at** (Vercel).

Ablösung einer alten PHP/HTML-Einzelseitenanwendung. Gleiche UX, moderner Stack.

## Aktueller Status (Stand: Juni 2026)

- App läuft produktiv auf pricetag.musclezone.at
- Auth ist **absichtlich deaktiviert** — `src/proxy.ts` lässt alles durch (kein Login nötig)
- Datenbank-Migrationen `0001` und `0002` sind in Supabase bereits eingespielt
- ~2048 Produkte von helloCash im Sync; Kategorien werden automatisch angelegt
- Env-Variablen sind in Vercel gesetzt (nicht in `.env.local` lokal)

## Was ist NOT the Next.js you know

<!-- BEGIN:nextjs-agent-rules -->
Diese Version (16.x) hat Breaking Changes — Middleware heißt `proxy.ts`, nicht
`middleware.ts`. APIs und Dateistruktur können von Training-Daten abweichen.
Vor Code-Änderungen: `node_modules/next/dist/docs/` lesen, Deprecation-Hinweise beachten.
<!-- END:nextjs-agent-rules -->

## Stack

- Next.js 16 App Router + React 19 + TypeScript
- Tailwind CSS v4
- Supabase Postgres + Supabase Auth (Auth aktuell deaktiviert)
- Vercel Deployment (branch: `main` → auto-deploy)
- helloCash REST API v1 (read-only, serverseitig)

## Wichtige Architektur-Entscheidungen

- **`src/proxy.ts`** = Next.js 16 Middleware (nicht `middleware.ts`)
- **`effective_products` View** = Override gewinnt über Quelldaten (`override ?? source`)
- **`product_overrides`** werden vom Sync NIEMALS überschrieben
- **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** ist der korrekte Env-Var-Name (Vercel hat diesen gesetzt)
  — der Code akzeptiert auch `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` als Fallback
- Admin-Client (`getSupabaseAdmin()`) ist lazy — wirft nicht beim Build wenn Vars fehlen
- JSX darf nicht innerhalb von try/catch stehen (Next.js 16 Lint-Regel)
- Alle Server-Seiten haben `createClient()` INNERHALB von try/catch

## Datenfluss Sync

helloCash (read-only) → `/api/hellocash/sync` POST → `products` Tabelle
Pagination: `?count=500&page=N` bis letzte Seite < 500 Items
Batch-Writes: 200er Chunks für Upserts, 500er Chunks für Timestamp-Updates
Kategorien: aus `articleGroup`-Feld → `categories` Tabelle → `category_id` auf Produkt

## Umgebungsvariablen (in Vercel gesetzt)

| Variable | Sichtbarkeit | Zweck |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client | Supabase-Projekt-URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client | Anon/Publishable-Key |
| `SUPABASE_SECRET_KEY` | nur Server | Service-Role-Key (Admin-Client, Sync) |
| `HELLOCASH_API_TOKEN` | nur Server | helloCash API-Token (nur lesen) |
| `HELLOCASH_API_BASE_URL` | Server | Basis-URL (default: https://api.hellocash.business/api/v1) |

## Noch offen / Pending

- helloCash Feldnamen im echten Response verifizieren (mapArticle.ts defensiv)
- Nach erstem vollständigen Sync: Kategorien in UI prüfen
- Auth wieder aktivieren wenn gewünscht (proxy.ts wiederherstellen)
- Eigene Domain ist bereits verbunden (pricetag.musclezone.at)
>>>>>>> origin/main
