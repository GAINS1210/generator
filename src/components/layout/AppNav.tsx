'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/labels', label: 'Generator' },
  { href: '/products', label: 'Produkte' },
  { href: '/settings', label: 'Einstellungen' },
  { href: '/sync', label: 'Sync' },
];

export function AppNav({ userEmail }: { userEmail?: string | null }) {
  const pathname = usePathname();

  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
        <Link href="/labels" className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          MuscleZone
        </Link>
        <ul className="flex flex-1 items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900'
                      : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
        {userEmail ? (
          <span className="hidden text-xs text-zinc-500 sm:inline dark:text-zinc-400">
            {userEmail}
          </span>
        ) : null}
      </nav>
    </header>
  );
}
