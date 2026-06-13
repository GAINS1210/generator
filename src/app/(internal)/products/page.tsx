import { createClient } from '@/lib/supabase/server';
import { fetchCategories, fetchEffectiveProducts } from '@/lib/products/queries';
import { ProductsTable } from '@/components/products/ProductsTable';
import type { Category, EffectiveProduct } from '@/types';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  let products: EffectiveProduct[] = [];
  let categories: Category[] = [];
  let errorMessage: string | null = null;

  try {
    const supabase = await createClient();

    try {
      // Try the effective_products view first (requires migrations to be applied).
      [products, categories] = await Promise.all([
        fetchEffectiveProducts(supabase),
        fetchCategories(supabase),
      ]);
    } catch {
      // Fallback: view doesn't exist yet — read raw products table instead.
      const { data: rawProducts } = await supabase
        .from('products')
        .select('id, source, source_id, name, manufacturer, quantity, unit, price_cents, currency, ean, category_id, active')
        .eq('active', true)
        .order('name', { ascending: true });

      const { data: rawCategories } = await supabase
        .from('categories')
        .select('id, name')
        .order('name', { ascending: true });

      products = (rawProducts ?? []).map((p) => ({
        ...p,
        category_name: null,
        icon: null,
        has_override: false,
      })) as EffectiveProduct[];

      categories = (rawCategories ?? []) as Category[];
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
  }

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-6 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
        <h1 className="mb-2 text-base font-semibold">Verbindungsfehler</h1>
        <p>Supabase konnte nicht erreicht werden. Bitte die Env-Variablen in Vercel prüfen.</p>
        <p className="mt-2 font-mono text-xs opacity-80">{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Produkte
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {products.length} Produkte
        </p>
      </div>
      <ProductsTable products={products} categories={categories} />
    </div>
  );
}
