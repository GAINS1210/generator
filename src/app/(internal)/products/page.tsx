import { getCachedProducts, getCachedCategories } from '@/lib/products/queries';
import { ProductsTable } from '@/components/products/ProductsTable';
import type { Category, EffectiveProduct } from '@/types';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  let products: EffectiveProduct[] = [];
  let categories: Category[] = [];
  let errorMessage: string | null = null;

  try {
    [products, categories] = await Promise.all([getCachedProducts(), getCachedCategories()]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
  }

  if (errorMessage) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-800">
        <h1 className="mb-2 text-base font-semibold">Verbindungsfehler</h1>
        <p className="font-mono text-xs opacity-80">{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold text-zinc-900">Produkte</h1>
        <p className="mt-1 text-sm leading-relaxed text-zinc-500">
          {products.length.toLocaleString('de-AT')} Produkte. Wichtige Felder direkt in der Tabelle bearbeiten,
          Details über die Zeile öffnen und eigene Produkte anlegen.
        </p>
      </div>
      <ProductsTable products={products} categories={categories} />
    </div>
  );
}
