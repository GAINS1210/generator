import Link from 'next/link';
import { notFound } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';
import { saveOverride, resetOverride } from '@/lib/products/overrides';
import { ProductEditForm } from '@/components/products/ProductEditForm';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: source } = await supabase
    .from('products')
    .select(
      'id, source, source_id, name, manufacturer, quantity, unit, price_cents, ean, active',
    )
    .eq('id', id)
    .maybeSingle();

  if (!source) {
    notFound();
  }

  const { data: override } = await supabase
    .from('product_overrides')
    .select(
      'display_name, manufacturer, quantity, unit, price_cents, ean, icon, label_note',
    )
    .eq('product_id', id)
    .maybeSingle();

  // Bind the product id to the server actions before passing to the client.
  const saveAction = saveOverride.bind(null, id);
  const resetAction = resetOverride.bind(null, id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/products"
          className="text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          ← Zurück zu Produkten
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {source.name ?? 'Produkt'}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Quelle: {source.source}
          {override ? ' · lokal geändert' : ''}
        </p>
      </div>

      <ProductEditForm
        source={source}
        override={override ?? null}
        hasOverride={Boolean(override)}
        saveAction={saveAction}
        resetAction={resetAction}
      />
    </div>
  );
}
