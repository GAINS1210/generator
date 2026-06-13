import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { fetchCategories, fetchEffectiveProducts } from '@/lib/products/queries';
import { ProductsTable } from '@/components/products/ProductsTable';
import type { Category, EffectiveProduct } from '@/types';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  let products: EffectiveProduct[] = [];
  let categories: Category[] = [];
  let errorMessage: string | null = null;

  try {
    const supabase = getSupabaseAdmin();
    [products, categories] = await Promise.all([
      fetchEffectiveProducts(supabase),
      fetchCategories(supabase),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
  }

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-6 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
        <h1 className="mb-2 text-base font-semibold">Verbindungsfehler</h1>
        <p className="font-mono text-xs opacity-80">{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Produkte</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{products.length} Produkte</p>
      </div>
      <ProductsTable products={products} categories={categories} />
    </div>
  );
}
