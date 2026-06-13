import { createClient } from '@/lib/supabase/server';
import { AppNav } from '@/components/layout/AppNav';

/**
 * Shared shell for all authenticated/internal pages. The proxy already
 * guarantees a logged-in user reaches these routes; here we just surface the
 * navigation and the current user's email.
 */
export default async function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 dark:bg-black">
      <AppNav userEmail={user?.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
        {children}
      </main>
    </div>
  );
}
