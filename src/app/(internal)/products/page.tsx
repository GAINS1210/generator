import { createClient } from '@/lib/supabase/server';
import { fetchCategories, fetchEffectiveProducts } from '@/lib/products/queries';
import { ProductsTable } from '@/components/products/ProductsTable';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  const supabase = await createClient();

  try {
    const [products, categories] = await Promise.all([
      fetchEffectiveProducts(supabase),
      fetchCategories(supabase),
    ]);

    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Produkte
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Effektive Daten (lokale Änderungen haben Vorrang vor helloCash).
          </p>
        </div>
        <ProductsTable products={products} categories={categories} />
      </div>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unbekannter Fehler';
    return (
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-6 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <h1 className="mb-2 text-base font-semibold">
          Produkte konnten nicht geladen werden
        </h1>
        <p>
          Vermutlich sind die Migrationen aus <code>supabase/migrations/</code>{' '}
          noch nicht eingespielt (die View <code>effective_products</code> fehlt).
        </p>
        <p className="mt-2 font-mono text-xs opacity-80">{message}</p>
      </div>
    );
  }
}
