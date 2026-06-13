'use server';

import { revalidatePath } from 'next/cache';

import { createClient } from '@/lib/supabase/server';

/**
 * Saved label selection sets (e.g. "Aktion Juni"). Stored in
 * label_selection_sets / label_selection_items. Sets are shared across the
 * store; we record the creating user but list all of them.
 */

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
  return { supabase, userId: user.id };
}

/** Creates a named selection set from the given product ids. */
export async function saveSelectionSet(name: string, productIds: string[]) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Name darf nicht leer sein');
  }
  if (productIds.length === 0) {
    throw new Error('Keine Produkte ausgewählt');
  }

  const { supabase, userId } = await requireUser();

  const { data: set, error: setError } = await supabase
    .from('label_selection_sets')
    .insert({ name: trimmed, user_id: userId })
    .select('id')
    .single();

  if (setError || !set) {
    throw new Error(`Failed to create selection set: ${setError?.message}`);
  }

  const items = productIds.map((productId, index) => ({
    selection_set_id: set.id,
    product_id: productId,
    sort_order: index,
  }));

  const { error: itemsError } = await supabase
    .from('label_selection_items')
    .insert(items);

  if (itemsError) {
    throw new Error(`Failed to save selection items: ${itemsError.message}`);
  }

  revalidatePath('/labels');
}

/** Returns the product ids belonging to a selection set, in order. */
export async function getSelectionItems(setId: string): Promise<string[]> {
  const { supabase } = await requireUser();

  const { data, error } = await supabase
    .from('label_selection_items')
    .select('product_id, sort_order')
    .eq('selection_set_id', setId)
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(`Failed to load selection: ${error.message}`);
  }

  return (data ?? []).map((row) => row.product_id as string);
}

/** Deletes a selection set (items cascade). */
export async function deleteSelectionSet(setId: string) {
  const { supabase } = await requireUser();

  const { error } = await supabase
    .from('label_selection_sets')
    .delete()
    .eq('id', setId);

  if (error) {
    throw new Error(`Failed to delete selection set: ${error.message}`);
  }

  revalidatePath('/labels');
}
