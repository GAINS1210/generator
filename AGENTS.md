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
